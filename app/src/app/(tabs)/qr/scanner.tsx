import { ComponentRef, useCallback, useEffect, useRef, useState } from "react";
import { AppState, Linking, StyleSheet, View } from "react-native";
import { BarcodeScanningResult, CameraView, useCameraPermissions } from "expo-camera";
import { router, useIsFocused } from "expo-router";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  ActivityIndicator,
  Appbar,
  Button,
  Icon,
  Portal,
  Surface,
  Text,
  Tooltip,
} from "react-native-paper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import { Dialog } from "@/components/ui/Dialog";
import { AppView } from "@/components/ui/AppView";
import { LiveClock } from "@/components/ui/LiveClock";
import { OfflineAttendanceIndicator } from "@/components/ui/OfflineAttendanceIndicator";
import { SafeView } from "@/components/ui/SafeView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useAuthOjt } from "@/store/auth.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { useTheme } from "@/store/settings.store";
import { getApiErrorMessage } from "@/utils/api";

const FRAME_SIZE = 240;
const FRAME_PADDING = 8;
const FRAME_MIN_SIZE = 96;
const FRAME_ANIMATION_MS = 200;
const CORNER_SIZE = 28;
const CORNER_WIDTH = 4;

const FRAME_TIMING = {
  duration: FRAME_ANIMATION_MS,
  easing: Easing.out(Easing.cubic),
};

type Rect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export default function QRScannerScreen() {
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const ojt = useAuthOjt();
  const theme = useTheme();

  const showSnackbar = useShowSnackbar();

  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const frameInitializedRef = useRef(false);
  const screenRef = useRef<ComponentRef<typeof View>>(null);
  const slotRef = useRef<ComponentRef<typeof View>>(null);

  const frameX = useSharedValue(0);
  const frameY = useSharedValue(0);
  const frameWidth = useSharedValue(FRAME_SIZE);
  const frameHeight = useSharedValue(FRAME_SIZE);

  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [permissionDismissed, setPermissionDismissed] = useState(false);
  const [scanning, setScanning] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [slot, setSlot] = useState<Rect | null>(null);

  const frameStyle = useAnimatedStyle(() => ({
    left: frameX.value,
    top: frameY.value,
    width: frameWidth.value,
    height: frameHeight.value,
  }));

  const animateFrameTo = useCallback(
    (rect: Rect) => {
      frameX.value = withTiming(rect.x, FRAME_TIMING);
      frameY.value = withTiming(rect.y, FRAME_TIMING);
      frameWidth.value = withTiming(rect.width, FRAME_TIMING);
      frameHeight.value = withTiming(rect.height, FRAME_TIMING);
    },
    [frameX, frameY, frameWidth, frameHeight],
  );

  // Measure the empty area between the header and bottom cards, relative to the camera
  const measureSlot = useCallback(() => {
    if (!screenRef.current) {
      return;
    }

    slotRef.current?.measureLayout(screenRef.current, (x, y, width, height) => {
      setSlot({ x, y, width, height });
    });
  }, []);

  // Keep the frame centered while idle; snapping to the QR bounds is handled on scan
  useEffect(() => {
    if (!slot) {
      return;
    }

    const centered: Rect = {
      x: slot.x + (slot.width - FRAME_SIZE) / 2,
      y: slot.y + (slot.height - FRAME_SIZE) / 2,
      width: FRAME_SIZE,
      height: FRAME_SIZE,
    };

    if (!frameInitializedRef.current) {
      frameX.value = centered.x;
      frameY.value = centered.y;
      frameWidth.value = centered.width;
      frameHeight.value = centered.height;
      frameInitializedRef.current = true;
      return;
    }

    if (scanning && !processing) {
      animateFrameTo(centered);
    }
  }, [
    slot,
    scanning,
    processing,
    animateFrameTo,
    frameX,
    frameY,
    frameWidth,
    frameHeight,
  ]);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) {
        clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (permission?.granted) {
      return;
    }

    const subscription = AppState.addEventListener("change", async (nextState) => {
      if (nextState === "active") {
        const updated = await getPermission();

        if (updated.granted) {
          setPermissionDismissed(false);
        }
      }
    });

    return () => {
      subscription.remove();
    };
  }, [permission?.granted, getPermission]);

  const { data: attendance } = useQuery({
    queryKey: ["attendance", "today"],
    queryFn: api.getTodayAttendance,
  });

  const qrAttendanceMutation = useMutation({
    mutationFn: (qrPayload: string) => api.submitQrAttendance({ qrPayload }),
    onSuccess: (attendance) => {
      queryClient.setQueryData(["attendance", "today"], attendance);
      queryClient.invalidateQueries({
        queryKey: ["attendance"],
        refetchType: "none",
      });
    },
  });

  const handleRequestPermission = useCallback(async () => {
    setPermissionDismissed(false);
    await requestPermission();
  }, [requestPermission]);

  const handleBarcodeScanned = useCallback(
    async ({ data, bounds }: BarcodeScanningResult) => {
      if (!scanning || processing) {
        return;
      }

      setScanning(false);
      setProcessing(true);

      if (bounds) {
        const size = Math.max(
          Math.max(bounds.size.width, bounds.size.height) + FRAME_PADDING * 2,
          FRAME_MIN_SIZE,
        );
        const centerX = bounds.origin.x + bounds.size.width / 2;
        const centerY = bounds.origin.y + bounds.size.height / 2;

        animateFrameTo({
          x: centerX - size / 2,
          y: centerY - size / 2,
          width: size,
          height: size,
        });
      }

      try {
        const result = await qrAttendanceMutation.mutateAsync(data);

        showSnackbar(
          result?.message ?? "Attendance logged successfully!",
          result?.message ? "info" : "success",
        );

        // Brief cooldown to avoid immediately re-scanning the same QR code
        resetTimerRef.current = setTimeout(() => {
          setScanning(true);
        }, 1500);
      } catch (error) {
        showSnackbar(getApiErrorMessage(error), "error");
        setScanning(true);
      } finally {
        setProcessing(false);
      }
    },
    [scanning, processing, qrAttendanceMutation, showSnackbar, animateFrameTo],
  );

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View
        style={[styles.permissionFallback, { backgroundColor: theme.colors.background }]}
      >
        <Portal>
          <Dialog.Confirm
            visible={isFocused && !permissionDismissed}
            title="Camera Access Needed"
            description="Allow camera access to scan the attendance QR code."
            cancelLabel="Not Now"
            actionLabel="Allow Camera"
            onCancel={() => setPermissionDismissed(true)}
            onAction={handleRequestPermission}
          />
        </Portal>

        {permissionDismissed && (
          <View style={styles.permissionContent}>
            <Icon
              source="camera-off-outline"
              size={ICON_SIZES["3xl"]}
              color={theme.colors.onSurfaceVariant}
            />

            <Text variant="titleMedium" style={styles.permissionTitle}>
              Camera Access Is Off
            </Text>

            <Text
              variant="bodyMedium"
              style={[
                styles.permissionDescription,
                { color: theme.colors.onSurfaceVariant },
              ]}
            >
              Turn on camera access to scan your attendance QR code.
            </Text>

            <Button
              mode="contained"
              onPress={
                permission.canAskAgain
                  ? () => setPermissionDismissed(false)
                  : () => Linking.openSettings()
              }
            >
              {permission.canAskAgain ? "Allow Camera Access" : "Open App Settings"}
            </Button>
          </View>
        )}
      </View>
    );
  }

  const slots = [
    Boolean(attendance?.morningIn),
    Boolean(attendance?.morningOut),
    Boolean(attendance?.afternoonIn),
    Boolean(attendance?.afternoonOut),
  ];

  const loggedCount = slots.filter(Boolean).length;
  const cornerColor = { borderColor: theme.colors.primary };

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.Action icon="qrcode-scan" />

        <View style={styles.titleContainer}>
          <Text variant="titleLarge" numberOfLines={1} style={styles.title}>
            QR Attendance
          </Text>

          <OfflineAttendanceIndicator />
        </View>

        <Tooltip title="Manual Attendance">
          <Appbar.Action
            icon="clipboard-text-clock-outline"
            onPress={() => router.navigate("/attendance/manual")}
          />
        </Tooltip>
      </Appbar.Header>

      <View ref={screenRef} style={styles.screen}>
        {isFocused && (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ["qr"],
            }}
            onBarcodeScanned={scanning ? handleBarcodeScanned : undefined}
          />
        )}

        {/* Scanner frame: centered while idle, snaps to the detected QR bounds */}
        <Animated.View pointerEvents="none" style={[styles.frame, frameStyle]}>
          <View style={[styles.corner, styles.cornerTopLeft, cornerColor]} />
          <View style={[styles.corner, styles.cornerTopRight, cornerColor]} />
          <View style={[styles.corner, styles.cornerBottomLeft, cornerColor]} />
          <View style={[styles.corner, styles.cornerBottomRight, cornerColor]} />
        </Animated.View>

        <AppView bottomInset pointerEvents="box-none">
          <View style={styles.content} pointerEvents="box-none">
            {/* Office, time, and quiet progress */}
            <Surface style={styles.header} elevation={2}>
              <View style={styles.flex}>
                <Text variant="titleSmall" numberOfLines={1}>
                  {ojt?.office?.name ?? "No office assigned"}
                </Text>

                <LiveClock
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                />
              </View>

              <View style={styles.progress}>
                <View style={styles.dots}>
                  {slots.map((logged, index) => (
                    <Icon
                      key={index}
                      source="circle"
                      size={ICON_SIZES.xs}
                      color={logged ? theme.colors.primary : theme.colors.outlineVariant}
                    />
                  ))}
                </View>

                <Text
                  variant="labelSmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {loggedCount}/4 logged
                </Text>
              </View>
            </Surface>

            {/* Empty area that the scanner frame is centered in */}
            <View
              ref={slotRef}
              style={styles.flex}
              onLayout={measureSlot}
              pointerEvents="none"
              collapsable={false}
            />

            <View style={styles.bottom} pointerEvents="box-none">
              <Surface style={styles.instruction} elevation={2}>
                {processing ? (
                  <>
                    <ActivityIndicator size="small" />
                    <Text variant="bodyMedium">Logging attendance…</Text>
                  </>
                ) : (
                  <Text variant="bodyMedium">Scan your supervisor's QR code</Text>
                )}
              </Surface>

              {/* Fallback */}
              <Surface style={styles.fallback} elevation={2}>
                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  Can't scan or your supervisor isn't available?
                </Text>

                <Button
                  mode="outlined"
                  icon="clipboard-text-clock-outline"
                  onPress={() => router.navigate("/attendance/manual")}
                >
                  Enter Attendance Manually
                </Button>
              </Surface>
            </View>
          </View>
        </AppView>
      </View>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    flexShrink: 1,
  },
  flex: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  permissionFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  permissionContent: {
    alignItems: "center",
    maxWidth: 320,
  },
  permissionTitle: {
    textAlign: "center",
    marginTop: 12,
    marginBottom: 8,
  },
  permissionDescription: {
    textAlign: "center",
    marginBottom: 20,
  },
  screen: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "space-between",
    gap: 16,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 16,
  },
  progress: {
    alignItems: "flex-end",
    gap: 4,
  },
  dots: {
    flexDirection: "row",
    gap: 4,
  },
  bottom: {
    alignItems: "stretch",
    gap: 12,
  },
  instruction: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  fallback: {
    padding: 16,
    borderRadius: 16,
    gap: 8,
  },
  frame: {
    position: "absolute",
  },
  corner: {
    position: "absolute",
    width: CORNER_SIZE,
    height: CORNER_SIZE,
  },
  cornerTopLeft: {
    top: 0,
    left: 0,
    borderTopWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderTopLeftRadius: 16,
  },
  cornerTopRight: {
    top: 0,
    right: 0,
    borderTopWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderTopRightRadius: 16,
  },
  cornerBottomLeft: {
    bottom: 0,
    left: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderLeftWidth: CORNER_WIDTH,
    borderBottomLeftRadius: 16,
  },
  cornerBottomRight: {
    bottom: 0,
    right: 0,
    borderBottomWidth: CORNER_WIDTH,
    borderRightWidth: CORNER_WIDTH,
    borderBottomRightRadius: 16,
  },
});

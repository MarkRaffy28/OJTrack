import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import { Tooltip } from "react-native-paper";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import {
  useOfflineAttendanceAvailable,
  useOfflineAttendanceSyncing,
} from "@/store/app.store";
import { useTheme } from "@/store/settings.store";

export function OfflineAttendanceIndicator() {
  const available = useOfflineAttendanceAvailable();
  const opacity = useSharedValue(1);
  const syncing = useOfflineAttendanceSyncing();
  const theme = useTheme();

  useEffect(() => {
    cancelAnimation(opacity);

    if (!available || syncing) {
      opacity.value = withRepeat(
        withTiming(0.25, {
          duration: 700,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true,
      );
    } else {
      opacity.value = 1;
    }

    return () => cancelAnimation(opacity);
  }, [available, syncing, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const backgroundColor = syncing
    ? theme.colors.palette.amber()
    : available
      ? theme.colors.palette.green()
      : theme.colors.palette.red();

  const tooltipTitle = syncing
    ? "Syncing Offline Attendance..."
    : `Offline Attendance ${available ? "Available" : "Unavailable"}`;

  return (
    <View style={styles.wrapper}>
      <Tooltip title={tooltipTitle}>
        <Animated.View
          style={[
            styles.indicator,
            { backgroundColor },
            animatedStyle,
          ]}
        />
      </Tooltip>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginLeft: 12,
  },
  indicator: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});

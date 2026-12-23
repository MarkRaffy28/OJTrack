import { useEffect } from "react";
import { Image, StyleSheet, View } from "react-native";
import { Text } from "react-native-paper";
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { AppView } from "@/components/ui/AppView";
import { QrSpinner } from "@/components/ui/QRSpinner";
import { useTheme } from "@/store/settings.store";

function LoadingDot({ index, color }: { index: number; color: string }) {
  const opacity = useSharedValue(0.2);

  useEffect(() => {
    // Delay sits outside the repeat, so the stagger stays constant
    opacity.value = withDelay(
      index * 200,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 300 }),
          withTiming(0.2, { duration: 300 }),
          withTiming(0.2, { duration: 300 }),
        ),
        -1,
      ),
    );
  }, [index, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: (0.2 - opacity.value) * 4 }],
  }));

  return (
    <Animated.View style={animatedStyle}>
      <Text variant="labelMedium" style={{ color }}>
        .
      </Text>
    </Animated.View>
  );
}

export function SplashScreen() {
  const theme = useTheme();

  return (
    <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
      <AppView>
        <Animated.View entering={FadeIn.duration(500)} style={styles.brand}>
          <Image
            source={require("../../assets/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />

          <Text variant="headlineMedium" style={styles.title}>
            OJTrack
          </Text>

          <Text
            variant="bodyMedium"
            style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
          >
            On-the-Job Training Attendance & Monitoring
          </Text>
        </Animated.View>

        <View style={styles.loading}>
          <QrSpinner />

          <View style={styles.loadingRow} accessible accessibilityLabel="Loading">
            <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              Loading
            </Text>

            {[0, 1, 2].map((index) => (
              <LoadingDot
                key={index}
                index={index}
                color={theme.colors.onSurfaceVariant}
              />
            ))}
          </View>
        </View>
      </AppView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  brand: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  logo: {
    width: 96,
    height: 96,
    borderRadius: 24,
    marginBottom: 12,
  },
  title: {
    fontWeight: "700",
  },
  centerText: {
    textAlign: "center",
  },
  loading: {
    alignItems: "center",
    gap: 16,
    paddingBottom: 48,
  },
  loadingRow: {
    flexDirection: "row",
  },
});

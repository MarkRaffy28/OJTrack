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

import { useOfflineAttendanceAvailable } from "@/store/app.store";

export function OfflineAttendanceIndicator() {
  const available = useOfflineAttendanceAvailable();
  const opacity = useSharedValue(1);

  useEffect(() => {
    cancelAnimation(opacity);

    if (!available) {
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
  }, [available, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <View style={styles.wrapper}>
      <Tooltip title={`Offline Attendance ${available ? "Available" : "Unavailable"}`}>
        <Animated.View
          style={[
            styles.indicator,
            { backgroundColor: available ? "#2E7D32" : "#D32F2F" },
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

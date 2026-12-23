import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { useTheme } from "@/store/settings.store";

const MATRIX = [
  "111111101011001111111",
  "100000101100101000001",
  "101110101010001011101",
  "101110101010101011101",
  "101110101011001011101",
  "100000100000001000001",
  "111111101010101111111",
  "000000001000000000000",
  "011010110111101011111",
  "001101000000001101110",
  "011011111010100010011",
  "100110010010001010001",
  "011100101101001001110",
  "000000001000010110010",
  "111111101010011110111",
  "100000100101010010001",
  "101110101110011011011",
  "101110100000001111010",
  "101110101100100110001",
  "100000101110001000010",
  "111111100000101010011",
];

const GRID = MATRIX.length;
const PITCH = 6;
const MODULE = PITCH - 1;
const SIZE = GRID * PITCH - 1;
const FINDER = 7 * PITCH - 1;
const SCAN_HEIGHT = 3;

// The three corner markers are drawn separately
const isFinder = (row: number, col: number) =>
  (row < 7 && col < 7) ||
  (row < 7 && col >= GRID - 7) ||
  (row >= GRID - 7 && col < 7);

// Columns of the dark data modules in each row
const ROWS = MATRIX.map((line, row) =>
  Array.from(line, (value, col) => ({ value, col }))
    .filter(({ value, col }) => value === "1" && !isFinder(row, col))
    .map(({ col }) => col),
);

const FINDER_POSITIONS = [
  { top: 0, left: 0 },
  { top: 0, right: 0 },
  { bottom: 0, left: 0 },
];

type ModuleRowProps = {
  row: number;
  columns: number[];
  color: string;
  progress: SharedValue<number>;
};

function ModuleRow({ row, columns, color, progress }: ModuleRowProps) {
  const top = row * PITCH;

  // Modules light up and grow as the scan line passes over them.
  // The minimum values keep the code readable.
  const animatedStyle = useAnimatedStyle(() => {
    const distance = Math.abs(progress.value * SIZE - (top + MODULE / 2));
    const glow = interpolate(distance, [0, 36], [1, 0], Extrapolation.CLAMP);

    return {
      opacity: 0.5 + glow * 0.5,
      transform: [{ scale: 0.8 + glow * 0.2 }],
    };
  });

  return columns.map((col) => (
    <Animated.View
      key={col}
      style={[
        styles.module,
        { top, left: col * PITCH, backgroundColor: color },
        animatedStyle,
      ]}
    />
  ));
}

export function QrSpinner() {
  const theme = useTheme();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );

    return () => cancelAnimation(progress);
  }, [progress]);

  const scanStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.value * (SIZE - SCAN_HEIGHT) }],
  }));

  return (
    <View
      style={styles.grid}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Loading"
    >
      {FINDER_POSITIONS.map((position, index) => (
        <View
          key={index}
          style={[styles.finder, position, { borderColor: theme.colors.primary }]}
        >
          <View
            style={[styles.finderDot, { backgroundColor: theme.colors.primary }]}
          />
        </View>
      ))}

      {ROWS.map((columns, row) => (
        <ModuleRow
          key={row}
          row={row}
          columns={columns}
          color={theme.colors.primary}
          progress={progress}
        />
      ))}

      <Animated.View
        style={[
          styles.scanLine,
          { backgroundColor: theme.colors.tertiary },
          scanStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    width: SIZE,
    height: SIZE,
  },
  module: {
    position: "absolute",
    width: MODULE,
    height: MODULE,
    borderRadius: 1.5,
  },
  finder: {
    position: "absolute",
    width: FINDER,
    height: FINDER,
    borderWidth: MODULE,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  finderDot: {
    width: 3 * PITCH - 1,
    height: 3 * PITCH - 1,
    borderRadius: 4,
  },
  scanLine: {
    position: "absolute",
    top: 0,
    left: -8,
    right: -8,
    height: SCAN_HEIGHT,
    borderRadius: 2,
    opacity: 0.35,
  },
});
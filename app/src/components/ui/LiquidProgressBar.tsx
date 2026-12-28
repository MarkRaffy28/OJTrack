import { useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from "react-native";

import { useTheme } from "@/store/settings.store";

type Props = {
  progress: number;
  height?: number;
  color?: string;
  style?: StyleProp<ViewStyle>;
};

const useNativeDriver = Platform.OS !== "web";

// x: fraction of bar width, size: fraction of height
const BUBBLES = [
  { x: 0.06, size: 0.22, duration: 1900, delay: 0 },
  { x: 0.18, size: 0.32, duration: 2400, delay: 700 },
  { x: 0.31, size: 0.18, duration: 1700, delay: 300 },
  { x: 0.44, size: 0.28, duration: 2200, delay: 1100 },
  { x: 0.57, size: 0.2, duration: 1800, delay: 500 },
  { x: 0.69, size: 0.34, duration: 2600, delay: 200 },
  { x: 0.81, size: 0.18, duration: 1600, delay: 900 },
  { x: 0.92, size: 0.26, duration: 2100, delay: 400 },
];

function useLoop(duration: number, delay = 0) {
  const value = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(value, {
        toValue: 1,
        duration,
        easing: Easing.linear,
        useNativeDriver,
      }),
    );

    const timer = setTimeout(() => loop.start(), delay);

    return () => {
      clearTimeout(timer);
      loop.stop();
    };
  }, [value, duration, delay]);

  return value;
}

type BubbleProps = (typeof BUBBLES)[number] & {
  width: number;
  height: number;
  color: string;
};

function Bubble({ x, size, duration, delay, width, height, color }: BubbleProps) {
  const t = useLoop(duration, delay);
  const d = height * size;

  return (
    <Animated.View
      style={{
        position: "absolute",
        left: x * width,
        top: height,
        width: d,
        height: d,
        borderRadius: d / 2,
        backgroundColor: color,
        opacity: t.interpolate({
          inputRange: [0, 0.2, 0.8, 1],
          outputRange: [0, 0.45, 0.3, 0],
        }),
        transform: [
          {
            translateY: t.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -height - d],
            }),
          },
        ],
      }}
    />
  );
}

export function LiquidProgressBar({ progress, height = 16, color, style }: Props) {
  const theme = useTheme();

  const tint = color ?? theme.colors.primary;

  const [width, setWidth] = useState(0);

  const value = useRef(new Animated.Value(0)).current;

  const front = useLoop(2600);
  const back = useLoop(3800);

  const clamped = Math.min(Math.max(progress, 0), 1);

  useEffect(() => {
    Animated.timing(value, {
      toValue: clamped,
      duration: 600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver,
    }).start();
  }, [value, clamped]);

  const blob = height * 2.4;

  const wave = (t: Animated.Value, shift: number, opacity: number) => (
    <Animated.View
      style={{
        position: "absolute",
        left: width - blob + shift,
        top: (height - blob) / 2,
        width: blob,
        height: blob,
        borderRadius: blob * 0.34,
        backgroundColor: tint,
        opacity,
        transform: [
          {
            rotate: t.interpolate({
              inputRange: [0, 1],
              outputRange: ["0deg", "360deg"],
            }),
          },
        ],
      }}
    />
  );

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[
        styles.track,
        {
          height,
          borderRadius: height / 2,
          backgroundColor: theme.colors.surfaceVariant,
        },
        style,
      ]}
    >
      {width > 0 && (
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            {
              transform: [
                {
                  translateX: value.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-width - height, height * 0.3],
                  }),
                },
              ],
            },
          ]}
        >
          {wave(back, height * 0.35, 0.35)}

          <View
            style={[
              styles.fill,
              {
                left: -height, // no gap at 100%
                width: width - blob / 2 + height,
                backgroundColor: tint,
              },
            ]}
          />

          {wave(front, 0, 1)}

          {BUBBLES.map((bubble) => (
            <Bubble
              key={bubble.x}
              {...bubble}
              width={width}
              height={height}
              color={theme.colors.onPrimary}
            />
          ))}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: "100%",
    overflow: "hidden",
  },
  fill: {
    position: "absolute",
    top: 0,
    bottom: 0,
  },
});

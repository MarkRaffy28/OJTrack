import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";

import { useTheme } from "@/store/settings.store";

const SIZES = {
  small: 24,
  large: 48,
};

type Props = {
  size?: keyof typeof SIZES | number;
  color?: string;
};

// x/y: corner direction from the center
const SHAPES = [
  { x: -1, y: -1, round: false },
  { x: 1, y: -1, round: false },
  { x: -1, y: 1, round: false },
  { x: 1, y: 1, round: true },
];

export function QrActivityIndicator({ size: sizeProp = "small", color }: Props) {
  const theme = useTheme();

  const size = typeof sizeProp === "number" ? sizeProp : SIZES[sizeProp];
  const tint = color ?? theme.colors.primary;

  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: 1400,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
    );

    loop.start();

    return () => loop.stop();
  }, [progress]);

  const shape = size * 0.45;
  const offset = size / 2 - shape / 2;
  const pull = size * 0.04;

  const rotate = progress.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        transform: [{ rotate }],
      }}
    >
      {SHAPES.map(({ x, y, round }) => (
        <Animated.View
          key={`${x}${y}`}
          style={[
            styles.shape,
            {
              width: shape,
              height: shape,
              left: offset * (x + 1),
              top: offset * (y + 1),
              borderColor: tint,
              borderWidth: round ? 0 : shape * 0.18,
              borderRadius: round ? shape / 2 : shape * 0.32,
              backgroundColor: round ? tint : "transparent",
              transform: [
                {
                  translateX: progress.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, -x * pull, 0],
                  }),
                },
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 0.5, 1],
                    outputRange: [0, -y * pull, 0],
                  }),
                },
              ],
            },
          ]}
        >
          {!round && (
            <View
              style={{
                width: shape * 0.28,
                height: shape * 0.28,
                borderRadius: shape * 0.1,
                backgroundColor: tint,
              }}
            />
          )}
        </Animated.View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shape: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});

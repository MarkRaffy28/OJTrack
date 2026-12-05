import { Image, StyleSheet } from "react-native";
import {
  GestureDetector,
  useCompetingGestures,
  useExclusiveGestures,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

const MIN_SCALE = 1;
const MAX_SCALE = 4;
const DOUBLE_TAP_SCALE = 2.5;

type Props = {
  source: string;
  onClose: () => void;
};

function clamp(value: number, min: number, max: number) {
  "worklet";

  return Math.min(Math.max(value, min), max);
}

export function ZoomableImage({ source, onClose }: Props) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedX = useSharedValue(0);
  const savedY = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);

  const clampTranslation = () => {
    "worklet";

    const maxX = (width.value * (scale.value - 1)) / 2;
    const maxY = (height.value * (scale.value - 1)) / 2;

    translateX.value = clamp(translateX.value, -maxX, maxX);
    translateY.value = clamp(translateY.value, -maxY, maxY);
  };

  const saveState = () => {
    "worklet";

    savedScale.value = scale.value;
    savedX.value = translateX.value;
    savedY.value = translateY.value;
  };

  const pinch = usePinchGesture({
    onUpdate: (event) => {
      scale.value = clamp(savedScale.value * event.scale, MIN_SCALE, MAX_SCALE);
      clampTranslation();
    },
    onFinalize: saveState,
  });

  const pan = usePanGesture({
    onUpdate: (event) => {
      if (scale.value <= MIN_SCALE) {
        return;
      }

      translateX.value = savedX.value + event.translationX;
      translateY.value = savedY.value + event.translationY;
      clampTranslation();
    },
    onFinalize: saveState,
  });

  const doubleTap = useTapGesture({
    numberOfTaps: 2,
    onDeactivate: () => {
      const zoomedIn = scale.value > MIN_SCALE;

      scale.value = withTiming(zoomedIn ? MIN_SCALE : DOUBLE_TAP_SCALE);
      translateX.value = withTiming(0);
      translateY.value = withTiming(0);

      savedScale.value = zoomedIn ? MIN_SCALE : DOUBLE_TAP_SCALE;
      savedX.value = 0;
      savedY.value = 0;
    },
  });

  const singleTap = useTapGesture({
    runOnJS: true,
    onDeactivate: () => {
      if (scale.value <= MIN_SCALE) {
        onClose();
      }
    },
  });

  const gesture = useCompetingGestures(
    useSimultaneousGestures(pinch, pan),
    useExclusiveGestures(doubleTap, singleTap),
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View
        style={[styles.container, animatedStyle]}
        onLayout={(event) => {
          width.value = event.nativeEvent.layout.width;
          height.value = event.nativeEvent.layout.height;
        }}
      >
        <Image source={{ uri: source }} style={styles.image} resizeMode="contain" />
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
  },

  image: {
    width: "100%",
    height: "100%",
  },
});

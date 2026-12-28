import {
  Children,
  ComponentRef,
  isValidElement,
  ReactElement,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { LayoutChangeEvent, ScrollView, View } from "react-native";
import { Badge, Icon, Text, TouchableRipple } from "react-native-paper";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { ICON_SIZES } from "@/constants/icons.constants";

import { useTabsStyles } from "./styles";
import { TabsScreen, TabsScreenProps } from "./TabsScreen";

export type Props = {
  children: ReactNode;
  defaultIndex?: number;
  index?: number;
  onChangeIndex?: (index: number) => void;
  mode?: "fixed" | "scrollable";
  swipeEnabled?: boolean;
  lazy?: boolean;
};

type TabLayout = { x: number; width: number };

const TIMING = { duration: 250, easing: Easing.out(Easing.cubic) };

function TabsRoot({
  children,
  defaultIndex = 0,
  index,
  onChangeIndex,
  mode = "fixed",
  swipeEnabled = true,
  lazy = true,
}: Props) {
  const styles = useTabsStyles({ mode });

  const screens = Children.toArray(children).filter(
    isValidElement,
  ) as ReactElement<TabsScreenProps>[];

  const count = screens.length;
  const disabled = screens.map((screen) => !!screen.props.disabled);
  const scrollable = mode === "scrollable";

  const [internalIndex, setInternalIndex] = useState(defaultIndex);

  const activeIndex = Math.max(0, Math.min(index ?? internalIndex, count - 1));

  const [width, setWidth] = useState(0);

  const pageWidth = useSharedValue(0);

  const [barWidth, setBarWidth] = useState(0);
  const [layouts, setLayouts] = useState<TabLayout[]>([]);
  const [visited, setVisited] = useState<number[]>([]);

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  // Page position as a float: 1.5 is halfway between tab 1 and tab 2.
  const position = useSharedValue(activeIndex);
  const target = useSharedValue(activeIndex);
  const start = useSharedValue(activeIndex);

  // Keep the active page and its neighbors mounted once seen.
  const nearby = [activeIndex - 1, activeIndex, activeIndex + 1].filter(
    (i) => i >= 0 && i < count,
  );

  if (nearby.some((i) => !visited.includes(i))) {
    setVisited([...new Set([...visited, ...nearby])]);
  }

  const commit = (next: number) => {
    if (next === activeIndex) return;

    setInternalIndex(next);
    onChangeIndex?.(next);
  };

  useEffect(() => {
    if (target.get() === activeIndex) return;

    target.set(activeIndex);
    position.set(withTiming(activeIndex, TIMING));
  }, [activeIndex, position, target]);

  // Center the active tab in scrollable mode.
  useEffect(() => {
    const layout = layouts[activeIndex];

    if (!scrollable || !layout) return;

    scrollRef.current?.scrollTo({
      x: Math.max(0, layout.x - (barWidth - layout.width) / 2),
      animated: true,
    });
  }, [activeIndex, barWidth, layouts, scrollable]);

  const pan = usePanGesture({
    enabled: swipeEnabled && count > 1,
    activeOffsetX: [-12, 12],
    failOffsetY: [-12, 12],
    onActivate: () => {
      "worklet";
      cancelAnimation(position);
      target.set(-1);
      start.set(position.get());
    },
    onUpdate: (event) => {
      "worklet";
      if (!width) return;

      const next = start.get() - event.translationX / width;
      const clamped = Math.min(Math.max(next, 0), count - 1);

      // Resistance past the first and last pages.
      position.set(clamped + (next - clamped) * 0.25);
    },
    onDeactivate: (event) => {
      "worklet";
      if (!width) return;

      const from = Math.round(start.get());
      const projected = position.get() - (event.velocityX * 0.2) / width;
      const step = Math.min(Math.max(Math.round(projected) - from, -1), 1);

      let next = from + step;

      // Skip disabled tabs in the swipe direction.
      while (step !== 0 && disabled[next]) next += step;

      if (next < 0 || next > count - 1) next = from;

      target.set(next);
      position.set(withTiming(next, TIMING));
      scheduleOnRN(commit, next);
    },
  });

  const pagesStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: -position.get() * pageWidth.get() }],
  }));

  const measured = layouts.slice(0, count);
  const ready = measured.length === count && measured.every((layout) => !!layout);

  const indicatorStyle = useAnimatedStyle(() => {
    if (!ready || count === 0) return { opacity: 0 };

    if (count === 1) {
      return {
        opacity: 1,
        width: measured[0].width,
        transform: [{ translateX: measured[0].x }],
      };
    }

    const input = measured.map((_, i) => i);

    return {
      opacity: 1,
      width: interpolate(
        position.get(),
        input,
        measured.map((layout) => layout.width),
        "clamp",
      ),
      transform: [
        {
          translateX: interpolate(
            position.get(),
            input,
            measured.map((layout) => layout.x),
            "clamp",
          ),
        },
      ],
    };
  });

  const handleTabLayout = (i: number, event: LayoutChangeEvent) => {
    const { x, width: tabWidth } = event.nativeEvent.layout;

    setLayouts((current) => {
      const next = [...current];
      next[i] = { x, width: tabWidth };
      return next;
    });
  };

  const bar = (
    <View style={styles.row} accessibilityRole="tablist">
      {screens.map((screen, i) => {
        const { label, icon, badge } = screen.props;
        const selected = i === activeIndex;
        const color = styles.labelColor(selected);

        return (
          <View
            key={screen.key}
            style={styles.tabWrapper}
            onLayout={(event) => handleTabLayout(i, event)}
          >
            <TouchableRipple
              onPress={() => commit(i)}
              disabled={disabled[i]}
              accessibilityRole="tab"
              accessibilityState={{ selected, disabled: disabled[i] }}
              style={styles.tab(disabled[i])}
            >
              <View style={styles.tabContent}>
                {icon && <Icon source={icon} size={ICON_SIZES.md} color={color} />}

                <Text
                  variant="titleSmall"
                  numberOfLines={1}
                  style={styles.label(selected)}
                >
                  {label}
                </Text>

                {badge !== undefined && badge !== false && (
                  <Badge size={typeof badge === "number" ? 18 : 8}>
                    {typeof badge === "number" ? badge : undefined}
                  </Badge>
                )}
              </View>
            </TouchableRipple>
          </View>
        );
      })}

      <Animated.View style={[styles.indicator, indicatorStyle]} />
    </View>
  );

  return (
    <View style={styles.container}>
      <View
        style={styles.bar}
        onLayout={(event) => setBarWidth(event.nativeEvent.layout.width)}
      >
        {scrollable ? (
          <ScrollView ref={scrollRef} horizontal showsHorizontalScrollIndicator={false}>
            {bar}
          </ScrollView>
        ) : (
          bar
        )}
      </View>

      <GestureDetector gesture={pan} touchAction="pan-y">
        <View
          style={styles.viewport}
          onLayout={(event) => {
            const next = event.nativeEvent.layout.width;

            // Ignore hidden screens, which can report 0 on web.
            if (!next) return;

            pageWidth.set(next);
            setWidth(next);
          }}
        >
          {width > 0 && (
            <Animated.View style={[styles.pages, pagesStyle]}>
              {screens.map((screen, i) => (
                <View
                  key={screen.key}
                  style={styles.page(width)}
                  aria-hidden={i !== activeIndex}
                >
                  {(!lazy || visited.includes(i)) && screen.props.children}
                </View>
              ))}
            </Animated.View>
          )}
        </View>
      </GestureDetector>
    </View>
  );
}

export const Tabs = Object.assign(TabsRoot, {
  Screen: TabsScreen,
});

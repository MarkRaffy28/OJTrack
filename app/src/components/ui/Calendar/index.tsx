import {
  memo,
  startTransition,
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { Button, IconButton, Menu, Text } from "react-native-paper";
import Animated, {
  cancelAnimation,
  Easing,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { ATTENDANCE_SESSION_STATUS } from "@/constants/attendance.constants";
import {
  AttendanceBase,
  AttendanceDisabledDatesResponse,
} from "@/schemas/attendance.schema";
import { AttendanceSessionStatus } from "@/types/attendance.types";
import {
  formatDateOnly,
  formatMonth,
  getCalendarDates,
  getDateParts,
  isSaturday,
  isSunday,
  parseDateOnly,
} from "@/utils/date.utils";
import { toCase } from "@/utils/string.utils";

import { CalendarDay } from "./CalendarDay";
import { useCalendarStyles } from "./styles";

export type CalendarDayData = AttendanceBase & {
  indicators?: AttendanceSessionStatus[];
};

type Props = {
  month: Date;
  selectedDate?: string;
  days?: CalendarDayData[];
  disabledDates?: AttendanceDisabledDatesResponse;
  allowSaturdayAttendance?: boolean;
  allowSundayAttendance?: boolean;

  onMonthChange?: (month: Date) => void;
  onDateSelect?: (date: string) => void;
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const EMPTY_DAYS: CalendarDayData[] = [];
const ANIMATION_DURATION = 220;
const ROW_HEIGHT = 48;
const ROW_GAP = 4;
const PAGE_GAP = 8;

// Months kept mounted on each side, as a buffer for rapid swipes.
const PAGE_OFFSETS = [-2, -1, 0, 1, 2];
const SPRING = {
  damping: 30,
  stiffness: 300,
  mass: 1,
  overshootClamping: true,
};

// A month key is year * 12 + monthIndex, so adjacent months differ by 1.
function getWeekCount(monthKey: number) {
  "worklet";
  const year = Math.floor(monthKey / 12);
  const monthIndex = monthKey % 12;
  const firstWeekday = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const totalDays = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();

  return Math.ceil((firstWeekday + totalDays) / 7);
}

type MonthPageProps = {
  monthKey: number;
  active: boolean;
  position: SharedValue<number>;
  width: SharedValue<number>;
  todayKey: string;
  selectedDate?: string;
  dayMap: Map<string, CalendarDayData>;
  disabledSet: Set<string>;
  allowSaturdayAttendance: boolean;
  allowSundayAttendance: boolean;
  onPress: (date: string) => void;
};

const MonthPage = memo(function MonthPage({
  monthKey,
  active,
  position,
  width,
  todayKey,
  selectedDate,
  dayMap,
  disabledSet,
  allowSaturdayAttendance,
  allowSundayAttendance,
  onPress,
}: MonthPageProps) {
  const styles = useCalendarStyles();

  const weeks = useMemo(() => {
    const year = Math.floor(monthKey / 12);
    const monthIndex = monthKey % 12;

    const cells = getCalendarDates(year, monthIndex).map((date) => {
      const parts = getDateParts(date);
      const key = formatDateOnly(date);
      const parsed = parseDateOnly(key);

      return {
        key,
        day: parts.day,
        outsideMonth: parts.month !== monthIndex + 1,
        saturday: isSaturday(parsed),
        sunday: isSunday(parsed),
      };
    });

    // Drop rows that fall entirely outside the month.
    return Array.from({ length: cells.length / 7 }, (_, index) =>
      cells.slice(index * 7, (index + 1) * 7),
    ).filter((week) => week.some((cell) => !cell.outsideMonth));
  }, [monthKey]);

  const pageStyle = useAnimatedStyle(() => {
    // Before layout is measured, keep other months far off screen.
    const step = width.value ? width.value + PAGE_GAP : 10000;

    return { transform: [{ translateX: (monthKey - position.value) * step }] };
  });

  return (
    <Animated.View
      style={[styles.page, styles.grid, pageStyle]}
      pointerEvents={active ? "auto" : "none"}
    >
      {weeks.map((week, index) => (
        <View key={index} style={styles.week}>
          {week.map((cell) => {
            const dayData = dayMap.get(cell.key);
            const disabled =
              disabledSet.has(cell.key) ||
              (!allowSaturdayAttendance && cell.saturday) ||
              (!allowSundayAttendance && cell.sunday);

            return (
              <CalendarDay
                key={cell.key}
                date={cell.key}
                day={cell.day}
                hours={dayData?.totalHours}
                indicators={disabled ? undefined : dayData?.indicators}
                today={todayKey === cell.key}
                selected={selectedDate === cell.key}
                disabled={disabled}
                outsideMonth={cell.outsideMonth}
                onPress={onPress}
              />
            );
          })}
        </View>
      ))}
    </Animated.View>
  );
});

export function Calendar({
  month,
  selectedDate,
  days = EMPTY_DAYS,
  disabledDates,
  allowSaturdayAttendance = false,
  allowSundayAttendance = false,
  onMonthChange,
  onDateSelect,
}: Props) {
  const styles = useCalendarStyles();

  const { year, month: monthNumber } = getDateParts(month);

  const monthKey = year * 12 + monthNumber - 1;
  const todayKey = formatDateOnly();

  const [viewKey, setViewKey] = useState(monthKey);
  const [menuVisible, setMenuVisible] = useState(false);
  const [menuYear, setMenuYear] = useState(() => Math.floor(monthKey / 12));

  const viewYear = Math.floor(viewKey / 12);

  // After a far jump, mount the target month first and its neighbors later.
  const deferredViewKey = useDeferredValue(viewKey);
  const pageOffsets = Math.abs(viewKey - deferredViewKey) > 2 ? [0] : PAGE_OFFSETS;

  const requestedRef = useRef<number[]>([]);
  const propKeyRef = useRef(monthKey);

  const canChangeMonth = Boolean(onMonthChange);

  const position = useSharedValue(monthKey);
  const target = useSharedValue(monthKey);
  const dragStart = useSharedValue(monthKey);
  const width = useSharedValue(0);

  const dayMap = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);

  const disabledSet = useMemo(
    () => new Set(Array.isArray(disabledDates) ? disabledDates : []),
    [disabledDates],
  );

  // Stable callbacks, so memoized pages and the gesture don't rebuild.
  const onDateSelectRef = useRef(onDateSelect);
  const onMonthChangeRef = useRef(onMonthChange);
  const swipingRef = useRef(false);

  useEffect(() => {
    onDateSelectRef.current = onDateSelect;
    onMonthChangeRef.current = onMonthChange;
  });

  const handleDateSelect = useCallback((date: string) => {
    // A mouse drag on web can still end in a press.
    if (!swipingRef.current) onDateSelectRef.current?.(date);
  }, []);

  const setSwiping = useCallback((swiping: boolean) => {
    if (swiping) {
      swipingRef.current = true;
      return;
    }

    setTimeout(() => {
      swipingRef.current = false;
    }, 50);
  }, []);

  const requestMonth = useCallback((key: number) => {
    requestedRef.current.push(key);
    setViewKey(key);

    // The parent screen re-render can wait too.
    startTransition(() => {
      onMonthChangeRef.current?.(new Date(Date.UTC(Math.floor(key / 12), key % 12, 1)));
    });
  }, []);

  const slideTo = useCallback(
    (key: number) => {
      // For long jumps, start one month away so there is never a blank gap.
      if (Math.abs(key - position.value) > 1) {
        position.value = key - Math.sign(key - position.value);
      }

      target.value = key;

      position.value = withTiming(key, {
        duration: ANIMATION_DURATION,
        easing: Easing.out(Easing.cubic),
      });
    },
    [position, target],
  );

  useEffect(() => {
    const index = requestedRef.current.indexOf(monthKey);
    const unchanged = propKeyRef.current === monthKey;

    propKeyRef.current = monthKey;

    // The parent catching up with our own swipes must not move the calendar.
    if (index !== -1) {
      requestedRef.current.splice(0, index + 1);

      return;
    }

    if (unchanged) return;

    // Month changed from outside (e.g. a "today" button).
    requestedRef.current = [];

    setViewKey(monthKey);
    slideTo(monthKey);
  }, [month, monthKey, slideTo]);

  const handleStep = (offset: number) => {
    if (!canChangeMonth) return;

    const next = target.value + offset;

    slideTo(next);
    requestMonth(next);
  };

  const handleMonthSelect = (monthIndex: number) => {
    setMenuVisible(false);

    const next = menuYear * 12 + monthIndex;

    if (next === target.value) return;

    slideTo(next);
    requestMonth(next);
  };

  const swipe = usePanGesture({
    enabled: canChangeMonth,

    // Horizontal drags swipe the month; vertical drags keep scrolling.
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],

    onActivate: () => {
      cancelAnimation(position);
      dragStart.value = position.value;
      scheduleOnRN(setSwiping, true);
    },

    onUpdate: (event) => {
      const next = dragStart.value - event.translationX / (width.value + PAGE_GAP);

      position.value = Math.min(Math.max(next, target.value - 1), target.value + 1);
    },

    onDeactivate: (event) => {
      if (event.canceled) return;

      const velocity = -event.velocityX / (width.value + PAGE_GAP);
      const current = target.value;

      // Judge this swipe by its own travel, so a swipe that starts while
      // the last one is still sliding always counts.
      const travel =
        -(event.translationX + event.velocityX * 0.2) / (width.value + PAGE_GAP);
      const next = current + (travel > 0.5 ? 1 : travel < -0.5 ? -1 : 0);

      target.value = next;
      position.value = withSpring(next, { ...SPRING, velocity });

      if (next !== current) scheduleOnRN(requestMonth, next);
    },
    onFinalize: (event) => {
      if (event.canceled) position.value = withSpring(target.value, SPRING);

      scheduleOnRN(setSwiping, false);
    },
  });

  // Height follows the finger between 4, 5 and 6 week months.
  const viewportStyle = useAnimatedStyle(() => {
    const from = Math.floor(position.value);
    const progress = position.value - from;
    const fromRows = getWeekCount(from);
    const rows = fromRows + (getWeekCount(from + 1) - fromRows) * progress;

    return { height: rows * (ROW_HEIGHT + ROW_GAP) - ROW_GAP };
  });

  return (
    <View style={styles.container}>
      {/* Month Header */}
      <View style={styles.header}>
        <Menu
          visible={menuVisible}
          onDismiss={() => setMenuVisible(false)}
          anchorPosition="bottom"
          anchor={
            <Button
              mode="text"
              icon={canChangeMonth ? "menu-down" : undefined}
              contentStyle={styles.monthButton}
              labelStyle={styles.monthTitle}
              accessibilityLabel="Select month"
              disabled={!canChangeMonth}
              onPress={() => {
                setMenuYear(viewYear);
                setMenuVisible(true);
              }}
            >
              {formatMonth(new Date(Date.UTC(viewYear, viewKey % 12, 1)))}
            </Button>
          }
        >
          <View style={styles.yearRow}>
            <IconButton
              icon="chevron-left"
              accessibilityLabel="Previous year"
              onPress={() => setMenuYear((value) => value - 1)}
            />

            <Text variant="titleMedium">{menuYear}</Text>

            <IconButton
              icon="chevron-right"
              accessibilityLabel="Next year"
              onPress={() => setMenuYear((value) => value + 1)}
            />
          </View>

          <View style={styles.monthGrid}>
            {MONTHS.map((name, index) => (
              <Button
                key={name}
                compact
                mode={menuYear * 12 + index === viewKey ? "contained" : "text"}
                style={styles.monthCell}
                onPress={() => handleMonthSelect(index)}
              >
                {name}
              </Button>
            ))}
          </View>
        </Menu>

        <View style={styles.navigation}>
          <IconButton
            mode="contained-tonal"
            icon="chevron-left"
            accessibilityLabel="Previous month"
            onPress={() => handleStep(-1)}
          />

          <IconButton
            mode="contained-tonal"
            icon="chevron-right"
            accessibilityLabel="Next month"
            onPress={() => handleStep(1)}
          />
        </View>
      </View>

      {/* Weekdays */}
      <View style={styles.weekdays}>
        {WEEKDAYS.map((day, index) => {
          const blocked =
            (index === 0 && !allowSundayAttendance) ||
            (index === 6 && !allowSaturdayAttendance);

          return (
            <View key={day} style={styles.weekday}>
              <Text variant="labelMedium" style={styles.weekdayText(blocked)}>
                {day}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Calendar Days: two months on each side stay mounted */}
      <GestureDetector gesture={swipe} touchAction="pan-y">
        <Animated.View
          style={[styles.viewport, viewportStyle]}
          onLayout={(event) => {
            width.value = event.nativeEvent.layout.width;
          }}
        >
          {pageOffsets.map((offset) => viewKey + offset).map((key) => (
            <MonthPage
              key={key}
              monthKey={key}
              active={key === viewKey}
              position={position}
              width={width}
              todayKey={todayKey}
              selectedDate={selectedDate}
              dayMap={dayMap}
              disabledSet={disabledSet}
              allowSaturdayAttendance={allowSaturdayAttendance}
              allowSundayAttendance={allowSundayAttendance}
              onPress={handleDateSelect}
            />
          ))}
        </Animated.View>
      </GestureDetector>

      <View style={styles.legend}>
        {ATTENDANCE_SESSION_STATUS.map((status) => (
          <View key={status} style={styles.legendItem}>
            <View style={styles.indicator(status)} />

            <Text variant="labelSmall" style={styles.legendText}>
              {toCase(status, "title")}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
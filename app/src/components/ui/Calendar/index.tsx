import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { IconButton, Text } from "react-native-paper";
import Animated, {
  FadeIn,
  FadeInLeft,
  FadeInRight,
  LayoutAnimationConfig,
} from "react-native-reanimated";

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
const ANIMATION_DURATION = 220;

export function Calendar({
  month,
  selectedDate,
  days = [],
  disabledDates = [],
  allowSaturdayAttendance = false,
  allowSundayAttendance = false,
  onMonthChange,
  onDateSelect,
}: Props) {
  const styles = useCalendarStyles();

  const { year, month: monthNumber } = getDateParts(month);
  const monthIndex = monthNumber - 1;
  const monthKey = year * 12 + monthIndex;
  const todayKey = formatDateOnly();

  // Slide direction follows the month prop, so external changes animate too.
  const [transition, setTransition] = useState({ monthKey, forward: true });

  if (transition.monthKey !== monthKey) {
    setTransition({ monthKey, forward: monthKey > transition.monthKey });
  }

  const entering = (transition.forward ? FadeInRight : FadeInLeft).duration(
    ANIMATION_DURATION,
  );

  const dayMap = useMemo(() => new Map(days.map((day) => [day.date, day])), [days]);

  const weeks = useMemo(() => {
    const dates = getCalendarDates(year, monthIndex);

    const cells = dates.map((date) => {
      const parts = getDateParts(date);

      return {
        key: formatDateOnly(date),
        day: parts.day,
        outsideMonth: parts.month !== monthNumber,
      };
    });

    // Drop rows that fall entirely outside the month, leaving only the weeks it spans.
    return Array.from({ length: cells.length / 7 }, (_, index) =>
      cells.slice(index * 7, (index + 1) * 7),
    ).filter((week) => week.some((cell) => !cell.outsideMonth));
  }, [year, monthIndex, monthNumber]);

  const disabledSet = useMemo(
    () => new Set(Array.isArray(disabledDates) ? disabledDates : []),
    [disabledDates],
  );

  // Stable callback, so memoized days don't re-render when the parent does.
  const onDateSelectRef = useRef(onDateSelect);

  useEffect(() => {
    onDateSelectRef.current = onDateSelect;
  });

  const handleDateSelect = useCallback((date: string) => {
    onDateSelectRef.current?.(date);
  }, []);

  const handleMonthChange = (offset: number) => {
    onMonthChange?.(new Date(Date.UTC(year, monthIndex + offset, 1)));
  };

  return (
    <View style={styles.container}>
      <LayoutAnimationConfig skipEntering>
        {/* Month Header */}
        <View style={styles.header}>
          <Animated.View key={monthKey} entering={FadeIn.duration(ANIMATION_DURATION)}>
            <Text variant="titleLarge" style={styles.monthTitle}>
              {formatMonth(month)}
            </Text>
          </Animated.View>

          <View style={styles.navigation}>
            <IconButton
              mode="contained-tonal"
              icon="chevron-left"
              accessibilityLabel="Previous month"
              onPress={() => handleMonthChange(-1)}
            />

            <IconButton
              mode="contained-tonal"
              icon="chevron-right"
              accessibilityLabel="Next month"
              onPress={() => handleMonthChange(1)}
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

        {/* Calendar Days */}
        <View style={styles.viewport}>
          <Animated.View key={monthKey} entering={entering} style={styles.grid}>
            {weeks.map((week, index) => (
              <View key={index} style={styles.week}>
                {week.map((cell) => {
                  const dayData = dayMap.get(cell.key);
                  const date = parseDateOnly(cell.key);

                  const disabled =
                    disabledSet.has(cell.key) ||
                    (!allowSaturdayAttendance && isSaturday(date)) ||
                    (!allowSundayAttendance && isSunday(date));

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
                      onPress={handleDateSelect}
                    />
                  );
                })}
              </View>
            ))}
          </Animated.View>
        </View>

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
      </LayoutAnimationConfig>
    </View>
  );
}

import { memo } from "react";
import { Pressable, Text, View } from "react-native";

import { AttendanceSessionStatus } from "@/types/attendance.types";
import { useCalendarStyles } from "./styles";

export type Props = {
  date?: string;
  day: number;
  hours?: number;
  indicators?: AttendanceSessionStatus[];
  today?: boolean;
  selected?: boolean;
  disabled?: boolean;
  outsideMonth?: boolean;
  onPress?: (date: string) => void;
};

export const CalendarDay = memo(
  function CalendarDay({
    date = "",
    day,
    hours,
    indicators = [],
    today = false,
    selected = false,
    disabled = false,
    outsideMonth = false,
    onPress,
  }: Props) {
    const styles = useCalendarStyles({ today, selected, disabled, outsideMonth });
    const showHours = !disabled && indicators.length > 0 && hours !== undefined;

    return (
      <Pressable
        disabled={disabled}
        onPress={() => onPress?.(date)}
        accessibilityRole="button"
        accessibilityState={{ selected, disabled }}
        style={({ pressed }) => styles.day(pressed)}
      >
        <Text style={styles.dayText}>{day}</Text>

        <Text style={styles.hoursText}>{showHours ? `${hours}h` : " "}</Text>

        <View style={styles.indicators}>
          {indicators.map((status, index) => (
            <View key={index} style={styles.indicator(status)} />
          ))}
        </View>
      </Pressable>
    );
  },
  // Compare indicators by value: the parent may rebuild the array on each render.
  (prev, next) =>
    prev.date === next.date &&
    prev.day === next.day &&
    prev.hours === next.hours &&
    prev.today === next.today &&
    prev.selected === next.selected &&
    prev.disabled === next.disabled &&
    prev.outsideMonth === next.outsideMonth &&
    prev.onPress === next.onPress &&
    prev.indicators?.join() === next.indicators?.join(),
);

import { StyleSheet, TextStyle, ViewStyle } from "react-native";

import { ATTENDANCE_STATUS_COLORS } from "@/constants/attendance.constants";
import { useTheme } from "@/store/settings.store";
import { AttendanceSessionStatus } from "@/types/attendance.types";
import { getMaterialColor } from "@/utils/color.utils";
import { Props as DayProps } from "./CalendarDay";

type CalendarStyleProps = Pick<
  DayProps,
  "today" | "selected" | "disabled" | "outsideMonth"
>;

export const useCalendarStyles = ({
  today,
  selected,
  disabled,
  outsideMonth,
}: CalendarStyleProps = {}) => {
  const theme = useTheme();

  const dayColor = selected
    ? theme.colors.onPrimaryContainer
    : disabled
      ? theme.colors.error
      : today
        ? theme.colors.primary
        : theme.colors.onSurface;

  const styles = StyleSheet.create({
    container: {
      width: "100%",
      padding: 8,
      borderWidth: 1,
      borderRadius: 24,
      backgroundColor: theme.colors.surface,
      borderColor: theme.colors.outlineVariant,
    },

    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingLeft: 12,
      marginBottom: 8,
    },

    monthTitle: {
      fontWeight: "700",
    },

    navigation: {
      flexDirection: "row",
      alignItems: "center",
    },

    weekdays: {
      flexDirection: "row",
      gap: 4,
      marginBottom: 4,
    },

    weekday: {
      flex: 1,
      alignItems: "center",
      paddingVertical: 4,
    },

    weekdayText: {
      color: theme.colors.onSurfaceVariant,
    },

    viewport: {
      overflow: "hidden",
    },

    grid: {
      gap: 4,
    },

    week: {
      flexDirection: "row",
      gap: 4,
    },

    day: {
      flex: 1,
      height: 48,
      borderRadius: 12,
      borderWidth: 1.5,
      alignItems: "center",
      justifyContent: "center",
      borderColor: today ? theme.colors.primary : "transparent",
      opacity: outsideMonth ? 0.35 : 1,
    },

    dayText: {
      fontSize: 14,
      lineHeight: 22,
      fontWeight: selected || today ? "700" : "400",
      color: dayColor,
    },

    hoursText: {
      fontSize: 10,
      lineHeight: 14,
      fontWeight: "500",
      color: selected ? theme.colors.onPrimaryContainer : theme.colors.onSurfaceVariant,
    },

    indicators: {
      minHeight: 6,
      flexDirection: "row",
      flexWrap: "wrap",
      alignItems: "center",
      justifyContent: "center",
      gap: 2,
      paddingHorizontal: 2,
    },

    indicator: {
      width: 5,
      height: 5,
      borderRadius: 3,
    },

    legend: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "center",
      columnGap: 12,
      rowGap: 4,
      paddingTop: 12,
      paddingBottom: 4,
      paddingHorizontal: 4,
    },
    legendItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    legendText: {
      color: theme.colors.onSurfaceVariant,
    },
  });

  const { day, indicator, weekdayText, ...rest } = styles;

  return {
    ...rest,

    day: (pressed: boolean): ViewStyle => ({
      ...day,
      backgroundColor: selected
        ? theme.colors.primaryContainer
        : pressed
          ? theme.colors.surfaceVariant
          : "transparent",
    }),

    indicator: (status: AttendanceSessionStatus): ViewStyle => ({
      ...indicator,
      backgroundColor: getMaterialColor(ATTENDANCE_STATUS_COLORS[status]),
    }),

    weekdayText: (weekend: boolean): TextStyle => ({
      ...weekdayText,
      color: weekend ? theme.colors.error : weekdayText.color,
    }),
  };
};

import { StyleSheet, TextStyle, ViewStyle } from "react-native";

import { ATTENDANCE_STATUS_COLORS } from "@/constants/attendance.constants";
import { useTheme } from "@/store/settings.store";
import { AttendanceSessionStatus } from "@/types/attendance.types";
import { Props as DayProps } from "./CalendarDay";

type CalendarStyleProps = Pick<
  DayProps,
  "today" | "selected" | "disabled" | "outsideMonth"
>;

type Theme = ReturnType<typeof useTheme>;

const cache = new Map<string, ReturnType<typeof createStyles>>();

export const useCalendarStyles = ({
  today = false,
  selected = false,
  disabled = false,
  outsideMonth = false,
}: CalendarStyleProps = {}) => {
  const theme = useTheme();
  const { colors } = theme;

  const key = [
    colors.surface,
    colors.surfaceVariant,
    colors.onSurface,
    colors.onSurfaceVariant,
    colors.outlineVariant,
    colors.primary,
    colors.primaryContainer,
    colors.onPrimaryContainer,
    colors.error,
    today,
    selected,
    disabled,
    outsideMonth,
  ].join("|");

  let styles = cache.get(key);

  if (!styles) {
    styles = createStyles(theme, { today, selected, disabled, outsideMonth });
    cache.set(key, styles);
  }

  return styles;
};

function createStyles(
  theme: Theme,
  { today, selected, disabled, outsideMonth }: CalendarStyleProps,
) {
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
      marginBottom: 8,
    },
    monthTitle: {
      ...theme.fonts.titleLarge,
      fontWeight: "700",
      color: theme.colors.onSurface,
    },
    monthButton: {
      flexDirection: "row-reverse",
    },
    yearRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    monthGrid: {
      width: 240,
      flexDirection: "row",
      flexWrap: "wrap",
      rowGap: 4,
      paddingHorizontal: 6,
    },
    monthCell: {
      width: "33.33%",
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
    page: {
      position: "absolute",
      top: 0,
      left: 0,
      right: 0,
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
      backgroundColor: theme.colors.palette[ATTENDANCE_STATUS_COLORS[status]](),
    }),

    weekdayText: (weekend: boolean): TextStyle => ({
      ...weekdayText,
      color: weekend ? theme.colors.error : weekdayText.color,
    }),
  };
}
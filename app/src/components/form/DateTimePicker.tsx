import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { HelperText, Icon, Text, TextInput } from "react-native-paper";
import {
  DatePickerModal,
  DatePickerModalSingleProps,
  TimePickerModal,
} from "react-native-paper-dates";
import { IconSource } from "react-native-paper/lib/typescript/components/Icon";

import { Chip } from "@/components/ui/Chip";
import { ATTENDANCE_STATUS_COLORS } from "@/constants/attendance.constants";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useFieldContext } from "@/form/context";
import { useTheme } from "@/store/settings.store";
import { AttendanceSessionStatus } from "@/types/attendance.types";
import { formatDate, formatDateOnly, parseDateOnly } from "@/utils/date.utils";
import { capitalize } from "@/utils/string.utils";
import {
  formatDateNamedTime,
  formatHoursMinutes,
  formatNamedTime,
  formatTimeOnly,
  toISODateTime,
  toSeconds,
} from "@/utils/time.utils";

type PickerType = "datetime" | "date" | "time";

interface Props extends Omit<
  DatePickerModalSingleProps,
  "visible" | "date" | "onConfirm" | "onDismiss" | "mode" | "locale"
> {
  label: string;
  icon: IconSource;
  type?: PickerType;
  attendanceStatus?: AttendanceSessionStatus;
  disabled?: boolean;
  mode?: "view" | "edit";
}

const INPUT_ICONS: Record<PickerType, string> = {
  datetime: "calendar-clock",
  date: "calendar",
  time: "clock",
};

const formatAttendanceStatusLabel = (status: AttendanceSessionStatus) =>
  capitalize(status.replace(/([A-Z])/g, " $1").trim());

export function FormDateTimePicker({
  label,
  icon,
  type = "datetime",
  attendanceStatus,
  disabled = false,
  mode = "edit",
  ...pickerProps
}: Props) {
  const field = useFieldContext();
  const theme = useTheme();

  if (!field) {
    throw new Error("useFieldContext must be used within a Form");
  }

  const [activePicker, setActivePicker] = useState<"date" | "time" | null>(null);
  // datetime only: date chosen in step 1, waiting for the time
  const [pendingDate, setPendingDate] = useState<Date>();

  const {
    value,
    meta: { isTouched, errors },
  } = field.state;

  const error = isTouched && errors.length ? String(errors[0]?.message) : undefined;

  const stringValue = typeof value === "string" ? value : "";

  // calendar date of the value in the configured timezone
  const selectedDate =
    type !== "time" && stringValue
      ? parseDateOnly(type === "date" ? stringValue : new Date(stringValue))
      : undefined;

  // "HH:mm" or "HH:mm:ss" in the configured timezone, "" if empty or invalid
  const timeValue =
    type === "time"
      ? formatNamedTime(stringValue) && stringValue
      : type === "datetime" && stringValue
        ? formatTimeOnly(stringValue)
        : "";

  const seconds = timeValue ? toSeconds(timeValue) : 0;
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  const formatters: Record<PickerType, (value: string) => string> = {
    datetime: formatDateNamedTime,
    date: formatDate,
    time: formatNamedTime,
  };

  const displayValue = stringValue ? formatters[type](stringValue) : "";

  const iconColor = disabled
    ? theme.colors.onSurfaceDisabled
    : error
      ? theme.colors.error
      : theme.colors.primary;

  const labelColor = disabled
    ? theme.colors.onSurfaceDisabled
    : error
      ? theme.colors.error
      : theme.colors.onSurface;

  const statusColor = attendanceStatus
    ? theme.colors.palette[ATTENDANCE_STATUS_COLORS[attendanceStatus]]()
    : undefined;

  const handleOpen = () => {
    if (disabled) return;

    setActivePicker(type === "time" ? "time" : "date");
  };

  const close = () => {
    setActivePicker(null);
    setPendingDate(undefined);
    field.handleBlur();
    field.validate("blur");
  };

  const handleDateConfirm = ({ date }: { date?: Date }) => {
    if (date && type === "datetime") {
      setPendingDate(date);
      setActivePicker("time");
      return;
    }

    if (date) {
      field.handleChange(formatDateOnly(date));
    }

    close();
  };

  const handleTimeConfirm = ({
    hours: h,
    minutes: m,
  }: {
    hours: number;
    minutes: number;
  }) => {
    if (type === "time") {
      field.handleChange(formatHoursMinutes(h, m));
    } else if (pendingDate) {
      field.handleChange(toISODateTime(pendingDate, h, m));
    }

    close();
  };

  if (mode === "view") {
    return (
      <View style={[styles.viewCard, { backgroundColor: theme.colors.surfaceVariant }]}>
        <View style={[styles.viewIconBadge, { backgroundColor: theme.colors.surface }]}>
          <Icon source={icon} size={ICON_SIZES.lg} color={theme.colors.primary} />
        </View>

        <View style={styles.viewTextColumn}>
          <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
            {label}
          </Text>

          <View style={styles.viewFooter}>
            <Text
              variant="titleMedium"
              style={[styles.viewValue, { color: theme.colors.onSurface }]}
            >
              {displayValue || "—"}
            </Text>

            {attendanceStatus && (
              <Chip
                text={formatAttendanceStatusLabel(attendanceStatus)}
                size="small"
                variant="filled"
                style={[styles.statusChip, { backgroundColor: statusColor }]}
              />
            )}
          </View>
        </View>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        <View style={styles.labelRow}>
          <Icon source={icon} size={ICON_SIZES.md} color={iconColor} />

          <Text variant="labelLarge" style={[styles.labelText, { color: labelColor }]}>
            {label}
          </Text>

          {attendanceStatus && attendanceStatus !== "verified" && (
            <Chip
              text={formatAttendanceStatusLabel(attendanceStatus)}
              size="small"
              variant="filled"
              style={[styles.statusChip, { backgroundColor: statusColor }]}
            />
          )}
        </View>

        <Pressable onPress={handleOpen} disabled={disabled}>
          <View pointerEvents="none">
            <TextInput
              mode="outlined"
              value={displayValue}
              placeholder={`Select ${label}`}
              editable={false}
              disabled={disabled}
              error={!!error}
              outlineColor={theme.colors.outlineVariant}
              activeOutlineColor={theme.colors.primary}
              style={[styles.input, { backgroundColor: theme.colors.surfaceVariant }]}
              outlineStyle={styles.inputOutline}
              right={
                <TextInput.Icon
                  icon={INPUT_ICONS[type]}
                  onPress={handleOpen}
                  disabled={disabled}
                />
              }
            />
          </View>
        </Pressable>

        <HelperText type="error" visible={!!error} padding="none">
          {error}
        </HelperText>
      </View>

      {type !== "time" && (
        <DatePickerModal
          {...pickerProps}
          locale="en"
          mode="single"
          visible={activePicker === "date"}
          date={pendingDate ?? selectedDate}
          onDismiss={close}
          onConfirm={handleDateConfirm}
        />
      )}

      {type !== "date" && (
        <TimePickerModal
          locale="en"
          visible={activePicker === "time"}
          hours={hours}
          minutes={minutes}
          onConfirm={handleTimeConfirm}
          onDismiss={close}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 4,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  labelText: {
    fontWeight: "600",
  },
  statusChip: {
    marginLeft: "auto",
  },
  input: {
    fontSize: 15,
  },
  inputOutline: {
    borderRadius: 16,
  },
  viewCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 20,
    padding: 14,
    marginBottom: 12,
  },
  viewIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  viewTextColumn: {
    flex: 1,
    gap: 4,
  },
  viewFooter: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  viewValue: {
    fontWeight: "700",
  },
});

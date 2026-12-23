import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Appbar,
  Icon,
  Surface,
  Text,
  Tooltip,
} from "react-native-paper";
import { BottomSheetModal } from "@gorhom/bottom-sheet";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import { AttendanceFields } from "@/components/fields/AttendanceFields";
import { AppView } from "@/components/ui/AppView";
import { AttendanceIndicators } from "@/components/ui/AttendanceIndicators";
import { Calendar } from "@/components/ui/Calendar";
import {
  DateRangeDropdown,
  DateRangeOption,
  DateRangeValue,
} from "@/components/ui/DateRangeDropdown";
import { OfflineAttendanceIndicator } from "@/components/ui/OfflineAttendanceIndicator";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";
import { Sheet } from "@/components/ui/Sheet";
import { StatusPlaceholder } from "@/components/ui/StatusPlaceholder";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppForm } from "@/form/hook";
import { useRefresh } from "@/hooks/useRefresh";
import { AttendanceSummaryRange } from "@/schemas/attendance.schema";
import { useAuthOjt } from "@/store/auth.store";
import { useTheme } from "@/store/settings.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { getApiErrorMessage } from "@/utils/api.utils";
import { mapAttendance, mapAttendanceMonths } from "@/utils/attendance.utils";
import { formatDate, formatDateOnly } from "@/utils/date.utils";

const SUMMARY_RANGE_OPTIONS: DateRangeOption<AttendanceSummaryRange>[] = [
  { value: "all", label: "All Time" },
  { value: "month", label: "This Month" },
  { value: "week", label: "This Week" },
  { value: "date_range", label: "Date Range" },
];

type StatCardProps = {
  icon: string;
  color: string;
  label: string;
  value: string | number;
};

const StatCard = memo(function StatCard({ icon, color, label, value }: StatCardProps) {
  const theme = useTheme();

  return (
    <Surface mode="flat" elevation={1} style={styles.statCard}>
      <View style={styles.statHeader}>
        <Icon source={icon} size={ICON_SIZES.sm} color={color} />

        <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
          {label}
        </Text>
      </View>

      <Text variant="headlineSmall">{value}</Text>
    </Surface>
  );
});

type TimeSlotProps = {
  label: string;
  time?: string | null;
};

function TimeSlot({ label, time }: TimeSlotProps) {
  const theme = useTheme();

  return (
    <View style={styles.timeSlot}>
      <Text variant="labelMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>

      <Text variant="titleMedium">{time || "—"}</Text>
    </View>
  );
}

export default function AttendanceScreen() {
  const queryClient = useQueryClient();
  const ojt = useAuthOjt();
  const theme = useTheme();
  const showSnackbar = useShowSnackbar();

  const sheetRef = useRef<BottomSheetModal>(null);

  const [month, setMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(() => formatDateOnly());

  const [summaryFilter, setSummaryFilter] = useState<
    DateRangeValue<AttendanceSummaryRange>
  >({
    range: "all",
  });

  const {
    data: history,
    error,
    isError,
    isLoading,
  } = useQuery({
    queryKey: ["attendance", "history"],
    queryFn: api.getAttendanceHistory,
  });

  const { data: summary } = useQuery({
    queryKey: ["attendance", "summary", summaryFilter],
    queryFn: () => api.getAttendanceSummary(summaryFilter),
    enabled:
      summaryFilter.range !== "date_range" ||
      (Boolean(summaryFilter.start_date) && Boolean(summaryFilter.end_date)),
    placeholderData: keepPreviousData,
  });

  const { data: disabledDates } = useQuery({
    queryKey: ["attendance", "disabled-dates"],
    queryFn: api.getDisabledAttendanceDates,
  });

  const { data: todayAttendance } = useQuery({
    queryKey: ["attendance", "today"],
    queryFn: api.getTodayAttendance,
  });

  const { refreshing, refresh } = useRefresh({
    onRefresh: async () => {
      await queryClient.invalidateQueries({ queryKey: ["attendance"] });
    },
  });

  const attendance = useMemo(
    () => mapAttendanceMonths(history ?? [], ojt?.office),
    [history, ojt?.office],
  );

  const attendanceDays = useMemo(() => {
    const currentMonthKey = formatDateOnly(month).slice(0, 7);

    return (
      attendance.find(
        (item) => formatDateOnly(item.month).slice(0, 7) === currentMonthKey,
      )?.days ?? []
    );
  }, [attendance, month]);

  const attendanceToday = useMemo(
    () => mapAttendance(todayAttendance ?? null),
    [todayAttendance],
  );

  const formValues = useMemo(() => {
    const day = attendanceDays.find((item) => item.date === selectedDate);

    return {
      date: selectedDate,
      morningIn: day?.morningIn ?? null,
      morningInVerified: day?.morningInVerified ?? false,
      morningOut: day?.morningOut ?? null,
      morningOutVerified: day?.morningOutVerified ?? false,
      afternoonIn: day?.afternoonIn ?? null,
      afternoonInVerified: day?.afternoonInVerified ?? false,
      afternoonOut: day?.afternoonOut ?? null,
      afternoonOutVerified: day?.afternoonOutVerified ?? false,
      totalHours: day?.totalHours ?? 0,
    };
  }, [attendanceDays, selectedDate]);

  const form = useAppForm({ defaultValues: formValues });

  useEffect(() => {
    form.reset(formValues);
  }, [formValues, form]);

  useEffect(() => {
    if (isError) {
      showSnackbar(getApiErrorMessage(error), "error");
    }
  }, [isError, error, showSnackbar]);

  const handleDateSelect = useCallback((date: string) => {
    setSelectedDate(date);

    requestAnimationFrame(() => sheetRef.current?.present());
  }, []);

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.Action icon="calendar-check" />

        <Appbar.Content
          title={
            <View style={styles.titleContainer}>
              <Text variant="titleLarge" numberOfLines={1} style={styles.title}>
                Attendance
              </Text>

              <OfflineAttendanceIndicator />
            </View>
          }
        />

        <RefreshButton refreshing={refreshing} onPress={refresh} leftInset />

        <Tooltip title="Manual Attendance">
          <Appbar.Action
            icon="clipboard-text-clock-outline"
            onPress={() => router.navigate("/attendance/manual")}
          />
        </Tooltip>
      </Appbar.Header>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <AppView bottomInset>
          {isLoading ? (
            <View style={styles.centeredContainer}>
              <ActivityIndicator size="large" />
            </View>
          ) : isError ? (
            <StatusPlaceholder
              title="Failed to fetch attendance history"
              description="Please try again later."
            />
          ) : (
            <View style={styles.content}>
              <View>
                <View style={styles.filterRow}>
                  <DateRangeDropdown
                    value={summaryFilter}
                    options={SUMMARY_RANGE_OPTIONS}
                    onChange={setSummaryFilter}
                  />
                </View>

                <View style={styles.statGrid}>
                  <StatCard
                    icon="clock-time-seven-outline"
                    color={theme.colors.primary}
                    label="Rendered Hours"
                    value={`${summary?.renderedHours ?? 0} hrs`}
                  />

                  <StatCard
                    icon="calendar-check-outline"
                    color={theme.colors.success}
                    label="Present Days"
                    value={summary?.presentDays ?? 0}
                  />

                  <StatCard
                    icon="clock-alert-outline"
                    color={theme.colors.warning}
                    label="Late Days"
                    value={summary?.lateDays ?? 0}
                  />

                  <StatCard
                    icon="calendar-remove-outline"
                    color={theme.colors.error}
                    label="Absent Days"
                    value={summary?.absentDays ?? 0}
                  />
                </View>
              </View>

              <Surface mode="flat" elevation={1} style={styles.todayCard}>
                <View style={styles.todayHeader}>
                  <Text variant="titleMedium">Today’s Attendance</Text>

                  <AttendanceIndicators
                    attendance={attendanceToday}
                    office={ojt?.office}
                  />
                </View>

                <View style={styles.timeRow}>
                  <TimeSlot label="Morning In" time={attendanceToday?.morningIn} />
                  <TimeSlot label="Morning Out" time={attendanceToday?.morningOut} />
                </View>

                <View style={styles.timeRow}>
                  <TimeSlot label="Afternoon In" time={attendanceToday?.afternoonIn} />
                  <TimeSlot label="Afternoon Out" time={attendanceToday?.afternoonOut} />
                </View>
              </Surface>

              <Calendar
                month={month}
                selectedDate={selectedDate}
                days={attendanceDays}
                disabledDates={disabledDates}
                onMonthChange={setMonth}
                onDateSelect={handleDateSelect}
              />
            </View>
          )}
        </AppView>
      </ScrollView>

      <Sheet ref={sheetRef} snapPoints={["65%"]}>
        <Sheet.Title style={styles.sheetTitle}>{formatDate(selectedDate)}</Sheet.Title>

        <form.AppForm>
          <AttendanceFields
            form={form}
            fields={[
              "morningIn",
              "morningOut",
              "afternoonIn",
              "afternoonOut",
              "totalHours",
            ]}
          />
        </form.AppForm>
      </Sheet>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  titleContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  title: {
    flexShrink: 1,
  },
  centeredContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  content: {
    gap: 12,
  },
  filterRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statCard: {
    flexGrow: 1,
    flexBasis: "45%",
    gap: 4,
    padding: 12,
    borderRadius: 12,
  },
  statHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  todayCard: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
  },
  todayHeader: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  timeRow: {
    flexDirection: "row",
    gap: 12,
  },
  timeSlot: {
    flex: 1,
    gap: 2,
  },
  sheetTitle: {
    paddingBottom: 12,
  },
});

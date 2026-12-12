import { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Button, Icon, Surface, Text, Tooltip } from "react-native-paper";
import { router } from "expo-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import { AttendanceFields } from "@/components/fields/AttendanceFields";
import { AppView } from "@/components/ui/AppView";
import { OfflineAttendanceIndicator } from "@/components/ui/OfflineAttendanceIndicator";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { attendanceRepository } from "@/database/repositories/attendance.repository";
import { useAppForm } from "@/form/hook";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useRefresh } from "@/hooks/useRefresh";
import {
  AttendanceHistoryItem,
  ManualAttendanceRequest,
  ManualAttendanceRequestSchema,
} from "@/schemas/attendance.schema";

import { AttendanceSlot } from "@/types/database.types";
import { submitAttendance } from "@/services/attendanceSubmission.service";
import { useAuthOjt, useAuthSession } from "@/store/auth.store";
import { useTheme } from "@/store/settings.store";
import { getApiErrorMessage } from "@/utils/api";
import {
  formatDateOnly,
  formatNamedDate,
  formatTimeOnly,
  getManilaHour,
  getManilaTimeParts,
} from "@/utils/date.util";
import { getEstimatedServerTime } from "@/utils/serverTime";
import { manualAttendanceValidator } from "@/validators/attendance.validator";

const TIPS = [
  "Each entry uses the current server time, one slot at a time.",
  "Offline entries are saved and synced when you reconnect.",
  "Verified times can't be edited.",
];

export default function ManualAttendanceScreen() {
  const theme = useTheme();
  const queryClient = useQueryClient();
  const ojt = useAuthOjt();
  const session = useAuthSession();

  const { goBack } = useBackNavigation();

  const [isEditing, setIsEditing] = useState(false);

  const studentId = session?.user.role === "student" ? session.user.id : null;
  const ojtId = session?.user.role === "student" ? session.user.ojt?.id : null;

  const { data: attendance, refetch } = useQuery({
    queryKey: ["attendance", "today"],
    enabled: studentId !== null,
    queryFn: async (): Promise<AttendanceHistoryItem | null> => {
      try {
        return await api.getTodayAttendance();
      } catch (error) {
        const local = studentId
          ? await attendanceRepository.getByDate(studentId, formatDateOnly())
          : null;

        if (!local) throw error;

        return {
          id: local.serverId ?? 0,
          date: local.date,
          morningIn: local.morningIn,
          morningInVerified: local.morningInVerified,
          morningOut: local.morningOut,
          morningOutVerified: local.morningOutVerified,
          afternoonIn: local.afternoonIn,
          afternoonInVerified: local.afternoonInVerified,
          afternoonOut: local.afternoonOut,
          afternoonOutVerified: local.afternoonOutVerified,
          totalHours: 0,
          overtimeHours: local.overtimeHours,
          overtimeApproved: local.overtimeApproved,
        };
      }
    },
  });

  const { refreshing, refresh } = useRefresh({
    onRefresh: async () => {
      await refetch();
    },
  });

  const mutation = useMutation({
    mutationFn: async (data: ManualAttendanceRequest) => {
      if (isEditing && data.id > 0) {
        return api.updateManualAttendance(data);
      }

      if (!studentId || !ojtId) {
        throw new Error("Student OJT assignment is unavailable.");
      }

      const currentTime = new Date(getEstimatedServerTime() ?? Date.now());
      const isAfternoon = getManilaHour(currentTime) >= 12;

      const slot: AttendanceSlot =
        data.slot ??
        (!attendance?.morningIn && !isAfternoon
          ? "morningIn"
          : attendance?.morningIn && !attendance.morningOut && !isAfternoon
            ? "morningOut"
            : !attendance?.afternoonIn
              ? "afternoonIn"
              : "afternoonOut");

      return submitAttendance({
        studentId,
        ojtId,
        date: formatDateOnly(currentTime),
        slot,
        time: formatTimeOnly(currentTime),
        overtimeCutoff: ojt?.office?.overtimeCutoff,
        payload: { ...data, slot },
      });
    },
    onSuccess: () => {
      setIsEditing(false);
      queryClient.invalidateQueries({
        queryKey: ["attendance"],
      });
    },
  });

  const form = useAppForm({
    defaultValues: {
      id: 0,
      morningIn: undefined,
      morningInVerified: false,
      morningOut: undefined,
      morningOutVerified: false,
      afternoonIn: undefined,
      afternoonInVerified: false,
      afternoonOut: undefined,
      afternoonOutVerified: false,
    } as ManualAttendanceRequest,
    validators: {
      onMount: manualAttendanceValidator(
        ManualAttendanceRequestSchema,
        ojt?.office?.overtimeCutoff,
      ),
      onChange: manualAttendanceValidator(
        ManualAttendanceRequestSchema,
        ojt?.office?.overtimeCutoff,
      ),
      onSubmit: manualAttendanceValidator(
        ManualAttendanceRequestSchema,
        ojt?.office?.overtimeCutoff,
      ),
    },
    onSubmit: async ({ value }) => {
      try {
        await mutation.mutateAsync(value);
      } catch (error) {
        form.setFieldValue("slot", undefined);
        form.setErrorMap({ onSubmit: getApiErrorMessage(error) });
      }
    },
  });

  useEffect(() => {
    if (!attendance) return;

    form.setFieldValue("id", attendance.id);
    form.setFieldValue("morningIn", attendance.morningIn ?? undefined);
    form.setFieldValue("morningInVerified", attendance.morningInVerified);
    form.setFieldValue("morningOut", attendance.morningOut ?? undefined);
    form.setFieldValue("morningOutVerified", attendance.morningOutVerified);
    form.setFieldValue("afternoonIn", attendance.afternoonIn ?? undefined);
    form.setFieldValue("afternoonInVerified", attendance.afternoonInVerified);
    form.setFieldValue("afternoonOut", attendance.afternoonOut ?? undefined);
    form.setFieldValue("afternoonOutVerified", attendance.afternoonOutVerified);
    form.setFieldValue("slot", undefined);
  }, [attendance]);

  const slots = [
    Boolean(attendance?.morningIn),
    Boolean(attendance?.morningOut),
    Boolean(attendance?.afternoonIn),
    Boolean(attendance?.afternoonOut),
  ];

  const loggedCount = slots.filter(Boolean).length;
  const currentAttendanceTime = new Date(getEstimatedServerTime() ?? Date.now());
  const currentTimeParts = getManilaTimeParts(currentAttendanceTime);

  const isAfterChoiceThreshold =
    currentTimeParts.hour > 12 ||
    (currentTimeParts.hour === 12 && currentTimeParts.minute >= 30);

  const showSessionChoice =
    !isEditing &&
    isAfterChoiceThreshold &&
    attendance?.morningIn &&
    !attendance.morningOut &&
    !attendance.afternoonIn;

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/(tabs)/attendance")} />

        <Appbar.Content
          title={
            <View style={styles.titleContainer}>
              <Text variant="titleLarge" numberOfLines={1} style={styles.title}>
                Manual Attendance
              </Text>

              <OfflineAttendanceIndicator />
            </View>
          }
        />

        <RefreshButton refreshing={refreshing} onPress={refresh} leftInset />

        <Tooltip title="QR Attendance">
          <Appbar.Action
            icon="qrcode-scan"
            onPress={() => router.navigate("/(tabs)/qr/scanner")}
          />
        </Tooltip>
      </Appbar.Header>

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      >
        <AppView bottomInset>
          {/* Office, date, and progress */}
          <Surface style={[styles.card, styles.summary]} elevation={2}>
            <View style={styles.flex}>
              <Text variant="titleSmall" numberOfLines={1}>
                {ojt?.office?.name ?? "No office assigned"}
              </Text>

              <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {formatNamedDate()}
              </Text>
            </View>

            <View style={styles.progress}>
              <View style={styles.dots}>
                {slots.map((logged, index) => (
                  <Icon
                    key={index}
                    source="circle"
                    size={ICON_SIZES.xs}
                    color={logged ? theme.colors.primary : theme.colors.outlineVariant}
                  />
                ))}
              </View>

              <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
                {loggedCount}/4 logged
              </Text>
            </View>
          </Surface>

          {/* QR shortcut */}
          <Surface style={[styles.card, styles.section]} elevation={2}>
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              Your supervisor is available?
            </Text>

            <Button
              mode="outlined"
              icon="qrcode-scan"
              onPress={() => router.push("/qr/scanner")}
            >
              Scan QR Code
            </Button>
          </Surface>

          <form.AppForm>
            {/* Morning */}
            <Surface style={[styles.card, styles.section]} elevation={2}>
              <Text variant="titleSmall">Morning</Text>

              <AttendanceFields
                form={form}
                fields={["morningIn"]}
                editable={isEditing && !attendance?.morningInVerified}
              />

              <AttendanceFields
                form={form}
                fields={["morningOut"]}
                editable={isEditing && !attendance?.morningOutVerified}
              />
            </Surface>

            {/* Afternoon */}
            <Surface style={[styles.card, styles.section]} elevation={2}>
              <Text variant="titleSmall">Afternoon</Text>

              <AttendanceFields
                form={form}
                fields={["afternoonIn"]}
                editable={isEditing && !attendance?.afternoonInVerified}
              />

              <AttendanceFields
                form={form}
                fields={["afternoonOut"]}
                editable={isEditing && !attendance?.afternoonOutVerified}
              />
            </Surface>

            {showSessionChoice && (
              <Surface style={[styles.card, styles.section]} elevation={2}>
                <Text variant="titleSmall">Which are you logging?</Text>

                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  It's past 12:30 PM and both are empty.
                </Text>

                <Button
                  mode="outlined"
                  onPress={() => {
                    form.setFieldValue("slot", "morningOut");
                    form.handleSubmit();
                  }}
                >
                  Morning Out
                </Button>

                <Button
                  mode="outlined"
                  onPress={() => {
                    form.setFieldValue("slot", "afternoonIn");
                    form.handleSubmit();
                  }}
                >
                  Afternoon In
                </Button>
              </Surface>
            )}

            <View style={styles.hints}>
              {TIPS.map((tip) => (
                <View key={tip} style={styles.tip}>
                  <Icon
                    source="lightbulb-outline"
                    size={ICON_SIZES.sm}
                    color={theme.colors.primary}
                  />

                  <Text
                    variant="bodySmall"
                    style={[styles.flex, { color: theme.colors.onSurfaceVariant }]}
                  >
                    {tip}
                  </Text>
                </View>
              ))}
            </View>

            <form.ErrorMessage />

            <View style={styles.actions}>
              {attendance && !isEditing && (
                <Button mode="outlined" icon="pencil" onPress={() => setIsEditing(true)}>
                  Edit Times
                </Button>
              )}

              {isEditing && (
                <Button mode="outlined" onPress={() => setIsEditing(false)}>
                  Cancel
                </Button>
              )}

              <form.Submit
                submitLabel={isEditing ? "Save Changes" : "Log Attendance"}
                submittingLabel={isEditing ? "Saving…" : "Logging…"}
                allowSubmitWithoutChanges
              />
            </View>
          </form.AppForm>
        </AppView>
      </ScrollView>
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
  flex: {
    flex: 1,
  },
  card: {
    borderRadius: 16,
    marginBottom: 16,
  },
  summary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  progress: {
    alignItems: "flex-end",
    gap: 4,
  },
  dots: {
    flexDirection: "row",
    gap: 4,
  },
  section: {
    padding: 16,
    gap: 8,
  },
  hints: {
    gap: 8,
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  tip: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  actions: {
    gap: 8,
  },
});

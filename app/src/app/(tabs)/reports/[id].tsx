import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  Appbar,
  Button,
  Icon,
  Surface,
  Text,
  TextInput,
  Tooltip,
} from "react-native-paper";
import { ScrollView, StyleSheet, View } from "react-native";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import { AppKeyboardAvoidingView } from "@/components/ui/AppKeyboardAvoidingView";
import { AppView } from "@/components/ui/AppView";
import { Avatar } from "@/components/ui/Avatar";
import { ReportFields } from "@/components/fields/ReportsFields";
import { SafeView } from "@/components/ui/SafeView";
import { StatusPlaceholder } from "@/components/ui/StatusPlaceholder";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppForm } from "@/form/hook";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useFormData } from "@/hooks/useFormData";
import {
  FileData,
  Report,
  ReviewReportRequest,
  UpdateReportForm,
  UpdateReportFormSchema,
  UpdateReportRequest,
} from "@/schemas/report.schema";
import { useAuthUser } from "@/store/auth.store";
import { useTheme } from "@/store/settings.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { getApiErrorMessage } from "@/utils/api.utils";
import { getInitials } from "@/utils/string.utils";

export default function ReportDetailScreen() {
  const { id, report: reportParam } = useLocalSearchParams<{
    id: string;
    report?: string;
  }>();

  const { goBack } = useBackNavigation();
  const { appendFiles } = useFormData();

  const [report, setReport] = useState<Report | undefined>(() => {
    if (!reportParam) return undefined;

    try {
      return JSON.parse(reportParam) as Report;
    } catch {
      return undefined;
    }
  });

  const theme = useTheme();
  const queryClient = useQueryClient();
  const user = useAuthUser();

  const showSnackbar = useShowSnackbar();

  const [isEditing, setIsEditing] = useState(false);
  const [feedbackText, setFeedbackText] = useState("");

  const reportId = report?.id ?? Number(id);

  const isSupervisor = user?.role === "supervisor";

  const editMutation = useMutation({
    mutationFn: ({ reportId, data }: { reportId: number; data: UpdateReportRequest }) =>
      api.updateReport(reportId, data),

    onSuccess: (updatedReport) => {
      setReport(updatedReport);
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["report", reportId] });

      setIsEditing(false);
      showSnackbar("Report updated successfully");
      goBack("/reports");
    },
  });

  const reviewMutation = useMutation({
    mutationFn: (data: ReviewReportRequest) => api.reviewReport(reportId, data),

    onSuccess: (updatedReport) => {
      setReport(updatedReport);
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["report", reportId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });

      showSnackbar(`Report ${updatedReport.status} successfully`);
      goBack("/reports");
    },
    onError: (err) => {
      showSnackbar(getApiErrorMessage(err), "error");
    },
  });

  const form = useAppForm({
    defaultValues: {
      id: reportId || 0,
      type: "daily",
      submittedAt: "",
      deadline: null,
      documents: [],
      status: "pending",
      isLate: false,
      feedback: "",
      reviewedBy: null,
      reviewedAt: null,
    } as UpdateReportForm,
    validators: {
      onMount: UpdateReportFormSchema,
      onChange: UpdateReportFormSchema,
      onSubmit: UpdateReportFormSchema,
    },
    onSubmit: async ({ value }) => {
      if (
        isEditing &&
        JSON.stringify(value) === JSON.stringify(form.options.defaultValues)
      ) {
        setIsEditing(false);
        showSnackbar("No changes to save.");

        return;
      }

      try {
        const formData = new FormData();

        formData.append("type", value.type);

        if (value.status) formData.append("status", value.status);
        if (value.feedback) formData.append("feedback", value.feedback);

        await appendFiles(formData, "documents[]", value.documents, {
          existingFieldName: "existing_documents[]",
        });

        await editMutation.mutateAsync({ reportId: value.id, data: formData });
      } catch (err) {
        form.setErrorMap({ onSubmit: getApiErrorMessage(err) });
      }
    },
  });

  const resetFormFromReport = (report: Report) => {
    if (!report) return;

    const normalizedDocs: FileData[] = (report.documents || []).map((doc) => ({
      name: doc.name || "Document",
      uri: doc.uri || doc.url || "",
      url: doc.url,
      type: doc.type || doc.mimeType,
    }));

    let reviewedByLabel = report.reviewedBy ?? null;

    if (user && report.reviewedBy) {
      const myFullName = user.fullName || `${user.firstName} ${user.lastName}`.trim();
      if (
        report.reviewedBy === myFullName ||
        report.reviewedBy === user.username ||
        report.reviewedBy === (user as any).email
      ) {
        reviewedByLabel = "You";
      }
    }

    if (
      isSupervisor &&
      report.status !== "pending" &&
      (!reviewedByLabel || reviewedByLabel === user?.fullName)
    ) {
      reviewedByLabel = "You";
    }

    form.reset(
      {
        id: report.id,
        type: report.type,
        status: report.status,
        feedback: report.feedback || "",
        reviewedBy: reviewedByLabel,
        reviewedAt: report.reviewedAt ?? null,
        documents: normalizedDocs,
      } as UpdateReportForm,
      { keepDefaultValues: true },
    );
  };

  useEffect(() => {
    resetFormFromReport(report as any);

    if (report) {
      setFeedbackText(report.feedback || "");
    }
  }, [report]);

  if (!report) {
    return (
      <SafeView>
        <Appbar.Header elevated statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/reports")} />
          <Appbar.Content title="Report Details" />
        </Appbar.Header>

        <StatusPlaceholder
          title="No report record found"
          description="The report record you are looking for does not exist."
          actionLabel="Back to Reports"
          onAction={() => goBack("/reports")}
        />
      </SafeView>
    );
  }

  const statusStyles: Record<
    string,
    { icon: string; label: string; bg: string; fg: string }
  > = {
    pending: {
      icon: "clock-outline",
      label: "Pending review",
      bg: theme.colors.warningContainer,
      fg: theme.colors.onWarningContainer,
    },
    approved: {
      icon: "check-circle-outline",
      label: "Approved",
      bg: theme.colors.successContainer,
      fg: theme.colors.onSuccessContainer,
    },
    rejected: {
      icon: "close-circle-outline",
      label: "Rejected",
      bg: theme.colors.errorContainer,
      fg: theme.colors.onErrorContainer,
    },
  };
  const status = statusStyles[report.status ?? "pending"] ?? statusStyles.pending;

  const isPending = report.status === "pending";

  const reviewingStatus = reviewMutation.isPending
    ? reviewMutation.variables?.status
    : undefined;

  const review = (nextStatus: ReviewReportRequest["status"]) =>
    reviewMutation.mutate({
      status: nextStatus,
      feedback: feedbackText.trim() || undefined,
    });

  return (
    <SafeView>
      <form.AppForm>
        <Appbar.Header elevated statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/reports")} />
          <Appbar.Content title="Report Details" />

          {!isSupervisor &&
            (isEditing ? (
              <>
                <Tooltip title="Cancel">
                  <Appbar.Action
                    icon="close"
                    onPress={() => {
                      resetFormFromReport(report);
                      setIsEditing(false);
                    }}
                  />
                </Tooltip>

                <Tooltip title="Save Changes">
                  <Appbar.Action
                    icon="check"
                    onPress={() => void form.handleSubmit()}
                    disabled={editMutation.isPending}
                  />
                </Tooltip>
              </>
            ) : (
              <Tooltip title="Edit">
                <Appbar.Action icon="pencil" onPress={() => setIsEditing(true)} />
              </Tooltip>
            ))}
        </Appbar.Header>

        <AppKeyboardAvoidingView>
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <AppView bottomInset>
              <View style={[styles.statusBanner, { backgroundColor: status.bg }]}>
                <Icon source={status.icon} size={ICON_SIZES.xl} color={status.fg} />

                <Text variant="titleMedium" style={[styles.bold, { color: status.fg }]}>
                  {status.label}
                </Text>
              </View>

              {isSupervisor && report.role === "supervisor" && report.student && (
                <View style={styles.studentRow}>
                  <Avatar
                    source={report.student.profilePicture}
                    text={getInitials(report.student.fullName ?? "")}
                  />

                  <View style={styles.flex}>
                    <Text variant="titleMedium" style={styles.bold}>
                      {report.student.fullName}
                    </Text>

                    <Text
                      variant="bodySmall"
                      style={{ color: theme.colors.onSurfaceVariant }}
                    >
                      {report.student.email}
                    </Text>
                  </View>
                </View>
              )}

              <ReportFields
                form={form}
                fields={
                  isSupervisor
                    ? ["type", "deadline", "documents", "reviewedBy", "reviewedAt"]
                    : [
                        "type",
                        "deadline",
                        "documents",
                        "reviewedBy",
                        "reviewedAt",
                        "feedback",
                      ]
                }
                readOnlyFields={[
                  "type",
                  "deadline",
                  "reviewedBy",
                  "reviewedAt",
                  "feedback",
                ]}
                editable={!isSupervisor && isEditing}
              />

              {isSupervisor && (
                <Surface elevation={1} style={styles.feedbackCard}>
                  <Text variant="titleSmall" style={styles.bold}>
                    Feedback for trainee
                  </Text>

                  <TextInput
                    mode="outlined"
                    placeholder="What was done well, or what needs fixing?"
                    multiline
                    numberOfLines={4}
                    value={feedbackText}
                    onChangeText={setFeedbackText}
                    style={{ backgroundColor: theme.colors.surface }}
                  />

                  {!isPending && (
                    <Button
                      mode="contained"
                      icon="content-save-outline"
                      loading={reviewMutation.isPending}
                      disabled={reviewMutation.isPending}
                      onPress={() =>
                        review(report.status as ReviewReportRequest["status"])
                      }
                      style={styles.saveButton}
                    >
                      {reviewMutation.isPending ? "Saving Feedback..." : "Save Feedback"}
                    </Button>
                  )}
                </Surface>
              )}

              {isSupervisor && isPending && (
                <View style={styles.actionBar}>
                  <Button
                    mode="outlined"
                    icon="close"
                    textColor={theme.colors.error}
                    style={[styles.flex, { borderColor: theme.colors.error }]}
                    loading={reviewingStatus === "rejected"}
                    disabled={reviewMutation.isPending}
                    onPress={() => review("rejected")}
                  >
                    {reviewingStatus === "rejected" ? "Rejecting..." : "Reject"}
                  </Button>

                  <Button
                    mode="contained"
                    icon="check"
                    style={styles.flex}
                    loading={reviewingStatus === "approved"}
                    disabled={reviewMutation.isPending}
                    onPress={() => review("approved")}
                  >
                    {reviewingStatus === "approved" ? "Approving..." : "Approve"}
                  </Button>
                </View>
              )}

              <form.ErrorMessage />
            </AppView>
          </ScrollView>
        </AppKeyboardAvoidingView>
      </form.AppForm>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  bold: {
    fontWeight: "700",
  },
  statusBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 16,
    borderRadius: 16,
    marginBottom: 16,
  },
  studentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 16,
  },
  feedbackCard: {
    gap: 12,
    padding: 16,
    marginTop: 12,
    borderRadius: 16,
  },
  saveButton: {
    alignSelf: "flex-end",
  },
  actionBar: {
    flexDirection: "row",
    gap: 12,
    marginTop: 20,
  },
});

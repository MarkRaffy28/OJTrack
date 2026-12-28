import { useLocalSearchParams } from "expo-router";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Button, Surface } from "react-native-paper";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import { ReportAssignmentFields } from "@/components/fields/ReportAssignmentFields";
import { ReportFields } from "@/components/fields/ReportsFields";
import { AppView } from "@/components/ui/AppView";
import { SafeView } from "@/components/ui/SafeView";

import { useAppForm } from "@/form/hook";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useDownloadFile } from "@/hooks/useDownloadFile";
import { useFormData } from "@/hooks/useFormData";
import {
  CreateReportForm,
  CreateReportFormSchema,
  ReportAssignment,
} from "@/schemas/report.schema";
import { useReportTemplates } from "@/store/settings.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { getApiErrorMessage } from "@/utils/api.utils";
import { capitalize } from "@/utils/string.utils";

export default function NewReportScreen() {
  const { assignment } = useLocalSearchParams<{ assignment: string }>();

  const selectedAssignment: ReportAssignment = JSON.parse(assignment);

  const { downloadFile } = useDownloadFile();
  const { appendFiles } = useFormData();
  const { goBack } = useBackNavigation();

  const queryClient = useQueryClient();
  const templates = useReportTemplates();
  const showSnackbar = useShowSnackbar();

  const mutation = useMutation({
    mutationFn: api.createReport,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reports"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });

      showSnackbar("Report created successfully");
      goBack("/reports");
    },
  });

  const assignmentForm = useAppForm({
    defaultValues: {
      title: selectedAssignment?.title ?? "",
      type: selectedAssignment?.type ?? "daily",
      dueAt: selectedAssignment?.dueAt ?? null,
      allowLateSubmission: selectedAssignment?.allowLateSubmission ?? false,
    },
  });

  const form = useAppForm({
    defaultValues: {
      reportAssignmentId: selectedAssignment?.id ?? 0,
      documents: [],
    } as CreateReportForm,
    validators: {
      onMount: CreateReportFormSchema,
      onChange: CreateReportFormSchema,
      onSubmit: CreateReportFormSchema,
    },
    onSubmit: async ({ value: { reportAssignmentId, documents } }) => {
      try {
        const formData = new FormData();

        formData.append("reportAssignmentId", String(reportAssignmentId));

        await appendFiles(formData, "documents[]", documents, { requireUri: true });

        await mutation.mutateAsync(formData);
      } catch (error) {
        form.setErrorMap({ onSubmit: getApiErrorMessage(error) });
      }
    },
  });

  const template = selectedAssignment && templates[selectedAssignment.type];

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/reports")} />
        <Appbar.Content title="New Report" />
      </Appbar.Header>

      <form.AppForm>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <AppView bottomInset>
            <View style={styles.content}>
              {selectedAssignment && (
                <Surface mode="flat" elevation={1} style={styles.card}>
                  <assignmentForm.AppForm>
                    <ReportAssignmentFields
                      form={assignmentForm}
                      fields={["title", "type", "dueAt", "allowLateSubmission"]}
                      editable={false}
                    />
                  </assignmentForm.AppForm>

                  {template && (
                    <Button
                      icon="download"
                      mode="outlined"
                      onPress={() => downloadFile(template.url!)}
                    >
                      Download {capitalize(selectedAssignment.type)} Report Template
                    </Button>
                  )}
                </Surface>
              )}

              <ReportFields form={form} fields={["documents"]} />

              <View style={styles.footer}>
                <form.ErrorMessage />

                <form.Submit
                  submitLabel="Create"
                  submittingLabel="Creating..."
                  allowSubmitWithoutChanges
                />
              </View>
            </View>
          </AppView>
        </ScrollView>
      </form.AppForm>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    flex: 1,
    gap: 12,
  },
  card: {
    gap: 12,
    padding: 16,
    borderRadius: 16,
  },
  footer: {
    marginTop: "auto",
    gap: 8,
  },
});

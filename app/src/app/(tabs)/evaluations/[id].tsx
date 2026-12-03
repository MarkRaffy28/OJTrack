import { api } from "@/api";
import { SafeView } from "@/components/ui/SafeView";
import { StatusPlaceholder } from "@/components/ui/StatusPlaceholder";
import { CONTENT_MAX_WIDTH } from "@/constants/responsive.constants";
import { EvaluationInput } from "@/api/evaluation.api";
import { getApiErrorMessage } from "@/utils/api.util";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useRouterBack } from "@/hooks/useRouterBack";
import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import {
  ActivityIndicator,
  Appbar,
  Button,
  Card,
  Divider,
  Surface,
  Text,
  TextInput,
  useTheme,
} from "react-native-paper";
import { AppKeyboardAvoidingView } from "@/components/ui/AppKeyboardAvoidingView";
import { useShowSnackbar } from "@/store/snackbar.store";

export default function EvaluationScreen() {
  const { goBack } = useRouterBack();
  const { id } = useLocalSearchParams<{ id: string }>();
  const ojtId = Number(id);
  const theme = useTheme();
  const snackbar = useShowSnackbar();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["evaluation", ojtId],
    queryFn: () => api.getEvaluation(ojtId),
    enabled: Number.isInteger(ojtId) && ojtId > 0,
  });
  const [values, setValues] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState("");

  useEffect(() => {
    if (data?.evaluation) {
      setValues(
        Object.fromEntries(
          data.criteria.map(({ key }) => [
            key,
            String(data.evaluation?.scores[key] ?? "0"),
          ]),
        ),
      );
      setRemarks(data.evaluation.remarks ?? "");
    }
  }, [data]);

  const input = useMemo<EvaluationInput>(
    () => ({
      ...Object.fromEntries(
        (data?.criteria ?? []).map(({ key }) => [key, Number(values[key] || 0)]),
      ),
      remarks,
    }),
    [data?.criteria, values, remarks],
  );
  const total = Object.values(input)
    .filter((v): v is number => typeof v === "number")
    .reduce((sum, value) => sum + value, 0);

  const mutation = useMutation({
    mutationFn: (submit: boolean) =>
      submit ? api.submitEvaluation(ojtId, input) : api.saveEvaluation(ojtId, input),
    onSuccess: (_, submit) => {
      queryClient.invalidateQueries({ queryKey: ["evaluation", ojtId] });
      snackbar(
        submit ? "Evaluation submitted successfully" : "Evaluation saved as draft",
      );
      if (submit) goBack("/(tabs)/evaluations");
    },
    onError: (error) => snackbar(getApiErrorMessage(error), "error"),
  });
  const finalizeMutation = useMutation({
    mutationFn: () => api.finalizeEvaluation(ojtId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["evaluation", ojtId] });
      snackbar("Evaluation finalized successfully");
    },
    onError: (error) => snackbar(getApiErrorMessage(error), "error"),
  });

  if (isLoading)
    return (
      <SafeView style={{ backgroundColor: theme.colors.background }}>
        <View style={styles.center}>
          <ActivityIndicator size="large" />
        </View>
      </SafeView>
    );
  if (isError || !data)
    return (
      <SafeView style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Header statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/(tabs)/evaluations")} />
          <Appbar.Content title="Evaluation" />
        </Appbar.Header>
        <StatusPlaceholder
          title="Evaluation unavailable"
          description="The evaluation record could not be loaded."
        />
      </SafeView>
    );
  if (!data.eligible && !data.evaluation)
    return (
      <SafeView style={{ backgroundColor: theme.colors.background }}>
        <Appbar.Header statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/(tabs)/evaluations")} />
          <Appbar.Content title="Evaluation" />
        </Appbar.Header>
        <StatusPlaceholder
          title="Evaluation not open"
          description={`Evaluation opens ${data.triggerDays} day(s) before the OJT end date. An administrator may also open it manually.`}
        />
      </SafeView>
    );

  const disabled = !data.canEdit || mutation.isPending;
  return (
    <SafeView style={{ backgroundColor: theme.colors.background }}>
      <View style={styles.wrapper}>
        <Appbar.Header elevated statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/(tabs)/evaluations")} />
          <Appbar.Content title="Evaluate Trainee" />
        </Appbar.Header>
        <AppKeyboardAvoidingView>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Surface
              style={[styles.intro, { backgroundColor: theme.colors.elevation.level1 }]}
              elevation={1}
            >
              <Text variant="titleLarge" style={styles.bold}>
                Supervisor Evaluation
              </Text>
              <Text
                variant="bodyMedium"
                style={{ color: theme.colors.onSurfaceVariant, marginTop: 6 }}
              >
                Rate the trainee against each criterion. Scores must stay within the
                maximum points shown. Total possible score: 100 points.
              </Text>
              {data.evaluation && (
                <Text
                  variant="labelLarge"
                  style={{ color: theme.colors.primary, marginTop: 10 }}
                >
                  Status: {data.evaluation.status.toUpperCase()}
                </Text>
              )}
            </Surface>
            {data.criteria.map(({ key, label, points, description }) => (
              <Card key={key} style={styles.card}>
                <Card.Content>
                  <View style={styles.row}>
                    <Text variant="titleMedium" style={styles.bold}>
                      {label}
                    </Text>
                    <Text variant="labelLarge">/{points} pts</Text>
                  </View>
                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant, marginBottom: 8 }}
                  >
                    {description}
                  </Text>
                  <TextInput
                    mode="outlined"
                    label={`Score (0-${points})`}
                    keyboardType="numeric"
                    value={values[key] ?? ""}
                    disabled={disabled}
                    onChangeText={(value) =>
                      setValues((current) => ({
                        ...current,
                        [key]: value.replace(/\D/g, ""),
                      }))
                    }
                  />
                </Card.Content>
              </Card>
            ))}
            <TextInput
              mode="outlined"
              label="Remarks (optional)"
              multiline
              numberOfLines={4}
              value={remarks}
              disabled={disabled}
              onChangeText={setRemarks}
            />
            <Divider />
            <Text variant="headlineSmall" style={[styles.bold, { textAlign: "right" }]}>
              Total: {total} / 100
            </Text>
            {data.canEdit && (
              <View style={styles.actions}>
                <Button
                  mode="outlined"
                  disabled={mutation.isPending}
                  onPress={() => mutation.mutate(false)}
                >
                  Save Draft
                </Button>
                <Button
                  mode="contained"
                  loading={mutation.isPending}
                  onPress={() => mutation.mutate(true)}
                >
                  Submit Evaluation
                </Button>
              </View>
            )}
            {data.evaluation?.status === "submitted" && (
              <View style={styles.actions}>
                <Button
                  mode="contained"
                  loading={finalizeMutation.isPending}
                  onPress={() => finalizeMutation.mutate()}
                >
                  Finalize Evaluation
                </Button>
              </View>
            )}
          </ScrollView>
        </AppKeyboardAvoidingView>
      </View>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, width: "100%", maxWidth: CONTENT_MAX_WIDTH, alignSelf: "center" },
  content: { padding: 16, gap: 14 },
  intro: { borderRadius: 18, padding: 16 },
  card: { borderRadius: 16 },
  row: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bold: { fontWeight: "700" },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    paddingBottom: 24,
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});

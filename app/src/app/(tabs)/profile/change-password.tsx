import { ScrollView, StyleSheet } from "react-native";
import { router } from "expo-router";
import { Appbar, Button } from "react-native-paper";
import { useMutation } from "@tanstack/react-query";

import { api } from "@/api";
import { AppKeyboardAvoidingView } from "@/components/ui/AppKeyboardAvoidingView";
import { ChangePasswordFields } from "@/components/fields/ChangePasswordFields";
import { PasswordStrength } from "@/components/fields/PasswordStrength";
import { AppView } from "@/components/ui/AppView";
import { SafeView } from "@/components/ui/SafeView";

import { useAppForm } from "@/form/hook";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { ChangePasswordRequestSchema } from "@/schemas/auth.schema";
import { useShowSnackbar } from "@/store/snackbar.store";
import { useTheme } from "@/store/settings.store";
import { getApiErrorMessage } from "@/utils/api.util";
import { changePasswordValidator } from "@/validators/auth.validator";

export default function ChangePasswordScreen() {
  const theme = useTheme();
  const { goBack } = useBackNavigation();

  const showSnackbar = useShowSnackbar();

  const mutation = useMutation({
    mutationFn: api.changePassword,
    onSuccess: () => {
      showSnackbar("Password changed successfully");
      goBack("/(tabs)/profile");
    },
  });

  const form = useAppForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    validators: {
      onMount: changePasswordValidator(ChangePasswordRequestSchema),
      onChange: changePasswordValidator(ChangePasswordRequestSchema),
      onSubmit: changePasswordValidator(ChangePasswordRequestSchema),
    },
    onSubmit: async ({ value }) => {
      try {
        await mutation.mutateAsync(value);
      } catch (error) {
        form.setErrorMap({ onSubmit: getApiErrorMessage(error) });
      }
    },
  });

  return (
    <SafeView>
      <form.AppForm>
        <Appbar.Header elevated statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/(tabs)/profile")} />
          <Appbar.Content title="Change Password" />
        </Appbar.Header>

        <AppKeyboardAvoidingView>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            <AppView>
              <ChangePasswordFields form={form} />

              <Button
                mode="text"
                compact
                onPress={() => router.navigate("/forgot-password")}
                style={styles.forgotWrap}
                labelStyle={styles.forgotText}
                textColor={theme.colors.primary}
              >
                Forgot Password?
              </Button>

              <form.Subscribe selector={(state) => state.values.newPassword}>
                {(password) =>
                  password ? <PasswordStrength password={password} /> : null
                }
              </form.Subscribe>

              <form.ErrorMessage />

              <form.Submit
                submitLabel="Change Password"
                submittingLabel="Changing Password"
                style={styles.submitButton}
              />
            </AppView>
          </ScrollView>
        </AppKeyboardAvoidingView>
      </form.AppForm>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 20,
  },
  forgotWrap: {
    alignSelf: "flex-end",
    marginTop: 4,
    marginBottom: 20,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: "600",
  },
  submitButton: {
    marginTop: "auto",
  },
});

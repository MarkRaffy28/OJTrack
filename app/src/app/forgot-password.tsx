import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { Button, Icon, Surface, Text } from "react-native-paper";
import { router } from "expo-router";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";
import { useMutation } from "@tanstack/react-query";

import { api } from "@/api";
import { AppKeyboardAvoidingView } from "@/components/ui/AppKeyboardAvoidingView";
import { AppView } from "@/components/ui/AppView";
import { ContactFields } from "@/components/fields/ContactFields";
import { SafeView } from "@/components/ui/SafeView";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppForm } from "@/form/hook";
import { useRouterBack } from "@/hooks/useRouterBack";
import {
  ForgotPasswordRequest,
  ForgotPasswordRequestSchema,
} from "@/schemas/auth.schema";
import { useAuthUser } from "@/store/auth.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { useTheme } from "@/store/settings.store";
import { getApiErrorMessage } from "@/utils/api.util";
import { formatCountdown } from "@/utils/time.util";

const CONTENT_MAX_WIDTH = 480;

const NEXT_STEPS = [
  "Open your email inbox.",
  "Look for an email from ojtrack.ccs@gmail.com.",
  "Not there? Check your spam or junk folder.",
  "Tap the reset link.",
  "Fill out the form with your new password.",
];

type SendMutationInput = {
  data: ForgotPasswordRequest;
  isResend?: boolean;
};

export default function ForgotPasswordScreen() {
  const theme = useTheme();

  const showSnackbar = useShowSnackbar();
  const user = useAuthUser();
  
  const hasSentOnOpen = useRef(false);

  const { goBack } = useRouterBack();

  const [email, setEmail] = useState<string>(user?.email ?? "");
  const [step, setStep] = useState<number>(user ? 1 : 0);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const cooldown = resendAvailableAt
    ? Math.max(0, Math.ceil((resendAvailableAt - now) / 1000))
    : 0;

  const sendMutation = useMutation({
    mutationFn: ({ data }: SendMutationInput) => api.sendPasswordResetLink(data),

    onSuccess: (response) => {
      const availableAt = Date.parse(response.resendAvailableAt);

      setResendAvailableAt(availableAt);
      setNow(Date.now());
      setStep(1);

      if (response.resendAvailableAt) {
        showSnackbar("Password reset link sent successfully.");
      }
    },

    onError: (error) => {
      showSnackbar(getApiErrorMessage(error), "error");
    },
  });

  const form = useAppForm({
    defaultValues: {
      email: user?.email ?? "",
    },
    validators: {
      onMount: ForgotPasswordRequestSchema,
      onChange: ForgotPasswordRequestSchema,
      onSubmit: ForgotPasswordRequestSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        setEmail(value.email);
        await sendMutation.mutateAsync({ data: value });
      } catch {}
    },
  });

  useEffect(() => {
    if (!user?.email || !user?.emailVerifiedAt || hasSentOnOpen.current) return;

    hasSentOnOpen.current = true;
    sendMutation.mutate({ data: { email: user.email } });
  }, [user?.email]);

  // Countdown based on the server-provided timestamp.
  useEffect(() => {
    if (!resendAvailableAt) return;

    const timer = setInterval(() => {
      const current = Date.now();

      setNow(current);

      if (current >= resendAvailableAt) {
        setResendAvailableAt(null);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [resendAvailableAt]);

  const handleResend = () => {
    sendMutation.mutate({
      data: { email },
      isResend: true,
    });
  };

  const getResendLabel = () => {
    if (step === 0) return "Send code";
    if (sendMutation.isPending) return "Sending code...";
    if (sendMutation.isError) return "Try again";
    if (cooldown > 0) return `Resend code in ${formatCountdown(cooldown)}`;

    return "Resend code";
  };

  const mustVerifyFirst = !!user && !user.emailVerifiedAt;

  const iconSource = mustVerifyFirst
    ? "email-alert-outline"
    : step === 0
      ? "lock-reset"
      : cooldown > 0
        ? "email-fast-outline"
        : "lock-reset";

  const iconCircleColor = mustVerifyFirst
    ? theme.colors.warningContainer
    : theme.colors.primaryContainer;

  const iconColor = mustVerifyFirst
    ? theme.colors.onWarningContainer
    : theme.colors.onPrimaryContainer;

  const backButton = (
    <Pressable
      onPress={() => goBack("/(auth)/login")}
      style={styles.backButtonWrap}
      accessibilityRole="button"
      accessibilityLabel="Go back"
    >
      <View style={[styles.backButton, { borderColor: theme.colors.outline }]}>
        <Icon
          source="chevron-left"
          size={ICON_SIZES.md}
          color={theme.colors.onSurface}
        />
      </View>
    </Pressable>
  );

  const renderHeaderText = () => {
    if (mustVerifyFirst) {
      return (
        <>
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <Text variant="headlineSmall" style={styles.centerText}>
              Verify your email address first
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              Your email must be verified before you can reset your password.
            </Text>
          </Animated.View>
        </>
      );
    }

    if (step === 0) {
      return (
        <>
          <Animated.View entering={FadeInDown.delay(100).springify()}>
            <Text variant="headlineSmall" style={styles.centerText}>
              Enter your email address
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(200).springify()}>
            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              We'll send you a link to reset your password.
            </Text>
          </Animated.View>
        </>
      );
    }

    return (
      <>
        <Animated.View entering={FadeInDown.delay(100).springify()}>
          <Text variant="headlineSmall" style={styles.centerText}>
            Reset your password
          </Text>
        </Animated.View>

        {sendMutation.isPending && (
          <Animated.View entering={FadeIn} exiting={FadeOut}>
            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              Sending reset link...
            </Text>
          </Animated.View>
        )}

        {sendMutation.isSuccess && (
          <Animated.View entering={FadeIn} exiting={FadeOut}>
            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              A password reset link has been sent
            </Text>
          </Animated.View>
        )}

        {sendMutation.isError && (
          <Animated.View entering={FadeIn} exiting={FadeOut}>
            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.error }]}
            >
              An error occurred while sending the link.
            </Text>
          </Animated.View>
        )}

        <Animated.View entering={FadeInDown.delay(200).springify()}>
          <Text
            variant="titleMedium"
            style={[styles.centerText, { color: theme.colors.primary }]}
          >
            {email}
          </Text>
        </Animated.View>
      </>
    );
  };

  const renderBody = () => {
    if (mustVerifyFirst) return null;

    if (step === 0) {
      return (
        <form.AppForm>
          <Animated.View
            entering={FadeInDown.delay(250).springify()}
            style={styles.formWrap}
          >
            <ContactFields form={form} fields={["email"]} />
            <form.ErrorMessage />
          </Animated.View>

          <Animated.View
            entering={FadeInUp.delay(300).springify()}
            style={styles.footer}
          >
            <View style={styles.navigationWrap}>
              {backButton}

              <form.Submit
                submitLabel="Send link"
                submittingLabel="Sending link..."
                style={styles.actionButton}
              />
            </View>
          </Animated.View>
        </form.AppForm>
      );
    }

    return (
      <>
        {sendMutation.isSuccess && (
          <Animated.View
            entering={FadeInDown.delay(150).springify()}
            style={styles.cardWrapper}
          >
            <Surface elevation={1} style={styles.card}>
              <View style={styles.cardHeader}>
                <Icon
                  source="information-slab-circle-outline"
                  size={ICON_SIZES.md}
                  color={theme.colors.primary}
                />
                <Text variant="titleSmall">What's next?</Text>
              </View>

              {NEXT_STEPS.map((nextStep, index) => (
                <Animated.View
                  key={nextStep}
                  entering={FadeInDown.delay(300 + index * 100).springify()}
                  style={styles.stepRow}
                >
                  <View
                    style={[
                      styles.stepBadge,
                      { backgroundColor: theme.colors.secondaryContainer },
                    ]}
                  >
                    <Text
                      variant="labelMedium"
                      style={{ color: theme.colors.onSecondaryContainer }}
                    >
                      {index + 1}
                    </Text>
                  </View>

                  <Text variant="bodyMedium" style={styles.stepText}>
                    {nextStep}
                  </Text>
                </Animated.View>
              ))}
            </Surface>
          </Animated.View>
        )}

        <Animated.View entering={FadeInUp.delay(300).springify()} style={styles.footer}>
          <View style={styles.navigationWrap}>
            {backButton}

            <Animated.View layout={LinearTransition} style={styles.actionButton}>
              <Button
                mode="contained"
                onPress={handleResend}
                disabled={cooldown > 0 || sendMutation.isPending}
                loading={sendMutation.isPending}
              >
                {getResendLabel()}
              </Button>
            </Animated.View>
          </View>

          {cooldown > 0 && (
            <Animated.View entering={FadeIn} exiting={FadeOut}>
              <Text
                variant="bodySmall"
                style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
              >
                You can request another email when the countdown ends.
              </Text>
            </Animated.View>
          )}
        </Animated.View>
      </>
    );
  };

  return (
    <SafeView>
      <AppKeyboardAvoidingView>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AppView>
            <View style={styles.content}>
              <View style={styles.header}>
                <Animated.View
                  entering={ZoomIn.springify().damping(14)}
                  style={[styles.iconCircle, { backgroundColor: iconCircleColor }]}
                >
                  <Animated.View key={iconSource} entering={ZoomIn.springify()}>
                    <Icon
                      source={iconSource}
                      size={ICON_SIZES["4xl"]}
                      color={iconColor}
                    />
                  </Animated.View>
                </Animated.View>

                {renderHeaderText()}
              </View>

              {renderBody()}

              {mustVerifyFirst && (
                <Animated.View
                  entering={FadeInUp.delay(300).springify()}
                  style={styles.footer}
                >
                  <View style={styles.navigationWrap}>
                    {backButton}

                    <Button
                      mode="contained"
                      onPress={() => router.navigate("/profile/verify-email")}
                      style={styles.actionButton}
                    >
                      Verify email
                    </Button>
                  </View>
                </Animated.View>
              )}
            </View>
          </AppView>
        </ScrollView>
      </AppKeyboardAvoidingView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  content: {
    width: "100%",
    alignItems: "center",
    gap: 16,
    paddingVertical: 24,
  },
  header: {
    width: "100%",
    alignItems: "center",
    gap: 12,
  },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  centerText: {
    textAlign: "center",
  },
  formWrap: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
  },
  cardWrapper: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
  },
  card: {
    width: "100%",
    borderRadius: 32,
    padding: 20,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  stepBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  stepText: {
    flex: 1,
  },
  footer: {
    width: "100%",
    maxWidth: CONTENT_MAX_WIDTH,
    alignItems: "center",
    gap: 12,
  },
  navigationWrap: {
    flexDirection: "row",
    alignSelf: "stretch",
    gap: 12,
  },
  backButtonWrap: {
    width: 44,
    height: 44,
  },
  backButton: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  actionButton: {
    flex: 1,
  },
});

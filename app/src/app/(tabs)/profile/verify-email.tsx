import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Button, Icon, Surface, Text } from "react-native-paper";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  LinearTransition,
  ZoomIn,
} from "react-native-reanimated";
import { useMutation, useQuery } from "@tanstack/react-query";

import { api } from "@/api";
import { AppView } from "@/components/ui/AppView";
import { QrActivityIndicator } from "@/components/ui/QRActivityIndicator";
import { SafeView } from "@/components/ui/SafeView";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useAuthUser, useUpdateUser } from "@/store/auth.store";
import { useTheme } from "@/store/settings.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { formatCountdown } from "@/utils/time.utils";
import { getApiErrorMessage } from "@/utils/api.utils";
import { ICON_SIZES } from "@/constants/icons.constants";

const NEXT_STEPS = [
  "Open your email inbox.",
  "Look for an email from ojtrack.ccs@gmail.com.",
  "Not there? Check your spam or junk folder.",
  "Tap the verification link to verify your account.",
];

export default function VerifyEmailScreen() {
  const { goBack } = useBackNavigation();
  const theme = useTheme();
  const showSnackbar = useShowSnackbar();

  const user = useAuthUser();
  const updateUser = useUpdateUser();

  const hasSentOnOpen = useRef(false);

  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  const cooldown = resendAvailableAt
    ? Math.max(0, Math.ceil((resendAvailableAt - now) / 1000))
    : 0;

  const sendMutation = useMutation({
    mutationFn: (_isResend: boolean) => api.sendEmailVerificationLink(),

    onSuccess: (response, isResend) => {
      const availableAt = Date.parse(response.resendAvailableAt);

      setResendAvailableAt(availableAt);
      setNow(Date.now());

      if (isResend) {
        showSnackbar("Verification email sent successfully.");
      }
    },

    onError: (error) => {
      showSnackbar(getApiErrorMessage(error), "error");
    },
  });

  const meQuery = useQuery({
    queryKey: ["auth", "me"],
    queryFn: api.me,
    refetchInterval: (query) => {
      const user = query.state.data;

      return user?.emailVerifiedAt ? false : 5000;
    },
    refetchIntervalInBackground: false,
  });

  // Send automatically when the screen opens.
  useEffect(() => {
    if (hasSentOnOpen.current) return;

    hasSentOnOpen.current = true;
    sendMutation.mutate(false);
  }, [sendMutation.mutate]);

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

  useEffect(() => {
    const verifiedUser = meQuery.data;

    if (!verifiedUser?.emailVerifiedAt) return;

    updateUser(verifiedUser);

    showSnackbar("Email verified successfully!");
    router.replace("/home");
  }, [meQuery.data?.emailVerifiedAt]);

  const handleResend = () => {
    sendMutation.mutate(true);
  };

  const getResendLabel = () => {
    if (sendMutation.isPending) return "Sending link...";
    if (sendMutation.isError) return "Try again";
    if (cooldown > 0) return `Resend link in ${formatCountdown(cooldown)}`;

    return "Resend link";
  };

  const iconSource = cooldown > 0 ? "email-fast-outline" : "email-outline";

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/profile")} />
        <Appbar.Content title="Verify Email" />
      </Appbar.Header>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppView bottomInset>
          <View style={styles.content}>
            <View style={styles.header}>
              <Animated.View
                entering={ZoomIn.springify().damping(14)}
                style={[
                  styles.iconCircle,
                  { backgroundColor: theme.colors.primaryContainer },
                ]}
              >
                <Animated.View key={iconSource} entering={ZoomIn.springify()}>
                  <Icon
                    source={iconSource}
                    size={ICON_SIZES["4xl"]}
                    color={theme.colors.onPrimaryContainer}
                  />
                </Animated.View>
              </Animated.View>

              <Animated.View entering={FadeInDown.delay(100).springify()}>
                <Text variant="headlineSmall" style={styles.centerText}>
                  Verify your email
                </Text>
              </Animated.View>

              {sendMutation.isPending && (
                <Animated.View entering={FadeIn} exiting={FadeOut}>
                  <Text
                    variant="bodyMedium"
                    style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
                  >
                    Sending verification link...
                  </Text>
                </Animated.View>
              )}

              {sendMutation.isSuccess && (
                <Animated.View entering={FadeIn} exiting={FadeOut}>
                  <Text
                    variant="bodyMedium"
                    style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
                  >
                    We've sent a verification link to your email address.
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
                  {user?.email ?? "No email address found."}
                </Text>
              </Animated.View>
            </View>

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

                  {NEXT_STEPS.map((step, index) => (
                    <Animated.View
                      key={step}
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
                        {step}
                      </Text>
                    </Animated.View>
                  ))}
                </Surface>
              </Animated.View>
            )}

            <Animated.View
              entering={FadeInUp.delay(300).springify()}
              style={styles.footer}
            >
              <Animated.View layout={LinearTransition} style={styles.button}>
                <Button
                  mode="contained"
                  onPress={handleResend}
                  disabled={cooldown > 0 || sendMutation.isPending}
                  loading={sendMutation.isPending}
                >
                  {getResendLabel()}
                </Button>
              </Animated.View>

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

              {sendMutation.isSuccess && !user?.emailVerifiedAt && (
                <Animated.View
                  entering={FadeIn}
                  exiting={FadeOut}
                  style={styles.waitingRow}
                >
                  <View style={styles.spinnerSlot}>
                    {meQuery.isFetching && (
                      <Animated.View entering={FadeIn} exiting={FadeOut}>
                        <QrActivityIndicator size="small" />
                      </Animated.View>
                    )}
                  </View>

                  <Text
                    variant="bodySmall"
                    style={{ color: theme.colors.onSurfaceVariant }}
                  >
                    Waiting for email verification...
                  </Text>
                </Animated.View>
              )}
            </Animated.View>
          </View>
        </AppView>
      </ScrollView>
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
    justifyContent: "space-between",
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
  cardWrapper: {
    width: "100%",
    maxWidth: 480,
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
    maxWidth: 480,
    alignItems: "center",
    gap: 12,
  },
  button: {
    alignSelf: "stretch",
  },
  waitingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  spinnerSlot: {
    width: 20,
    height: 20,
  },
});

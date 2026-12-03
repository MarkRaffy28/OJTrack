import { Platform } from "react-native";
import { Redirect } from "expo-router";
import { useAuthStore } from "@/store/auth.store";
import { useSettingsStore } from "@/store/settings.store";

export default function Index() {
  const { session } = useAuthStore();
  const hasSeenOnboarding = useSettingsStore((s) => s.hasSeenOnboarding);

  // Web always displays Laravel homepage
  if (Platform.OS === "web" && (!session)) {
    return <Redirect href="onboarding" />;
  }

  // Native first-visit onboarding
  if (Platform.OS !== "web" && !hasSeenOnboarding) {
    return <Redirect href="onboarding" />;
  }

  // Unauthenticated native users
  if (!session) {
    return <Redirect href="(auth)/login" />;
  }

  if (session.user?.status === "pre_activated") {
    return <Redirect href="complete-registration" />;
  }

  return <Redirect href="(tabs)/home" />;
}

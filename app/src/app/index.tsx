import { Redirect } from "expo-router";
import { useAuthStore } from "@/store/auth.store";
import { useSettingsStore } from "@/store/settings.store";

export default function Index() {
  const { session } = useAuthStore();
  const hasSeenOnboarding = useSettingsStore((s) => s.hasSeenOnboarding);

  if (!hasSeenOnboarding) {
    return <Redirect href="onboarding" />;
  }

  if (!session) {
    return <Redirect href="(auth)/login" />;
  }

  if (session.user?.status === "pre_activated") {
    return <Redirect href="complete-registration" />;
  }

  return <Redirect href="(tabs)/home" />;
}

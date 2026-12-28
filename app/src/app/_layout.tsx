import "react-native-gesture-handler";
import "@/config/network.config";
import "@/config/notification.config";
import "@/utils/array.utils";

import { useEffect, useRef, useState } from "react";
import { Stack } from "expo-router";

import { initializeApp } from "@/bootstrap/appInitialization";
import { AppDialogs } from "@/components/app/AppDialogs";
import { AppFeedback } from "@/components/app/AppFeedback";
import { AppStatusBar } from "@/components/app/AppStatusBar";

import { useAppUpdate } from "@/hooks/useAppUpdate";
import { useAttendanceSync } from "@/hooks/useAttendanceSync";
import { useNavigationEffects } from "@/hooks/app/useNavigationEffects";
import { useNetworkStatusFeedback } from "@/hooks/app/useNetworkStatusFeedback";

import { AppProviders } from "@/providers/AppProviders";
import { MandatoryUpdateScreen } from "@/screens/MandatoryUpdateScreen";
import { SplashScreen } from "@/screens/SplashScreen";
import { useAuthSession, useIsHydrated } from "@/store/auth.store";

export default function RootLayout() {
  const isAuthHydrated = useIsHydrated();
  const session = useAuthSession();

  const { requiredUpdate, checkForUpdate } = useAppUpdate();

  const initializedRef = useRef(false);

  const [isDatabaseReady, setIsDatabaseReady] = useState(false);

  // App initialization
  useEffect(() => {
    if (initializedRef.current) return;

    initializedRef.current = true;

    initializeApp(() => setIsDatabaseReady(true))
      .then(() => checkForUpdate())
      .catch((error) => {
        console.error("App initialization failed:", error);
      });
  }, [checkForUpdate]);

  // Attendance synchronization
  const studentId = session?.user?.role === "student" ? session.user.id : null;

  useAttendanceSync(studentId, isDatabaseReady);

  // App-level effects
  useNavigationEffects();
  useNetworkStatusFeedback();

  return (
    <AppProviders>
      <AppStatusBar />

      {!isAuthHydrated ? (
        <SplashScreen />
      ) : requiredUpdate ? (
        <MandatoryUpdateScreen />
      ) : (
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={!session}>
            <Stack.Screen name="(guest)" />
          </Stack.Protected>

          <Stack.Protected guard={session?.user?.status === "pre_activated"}>
            <Stack.Screen name="complete-registration" />
          </Stack.Protected>

          <Stack.Protected guard={session?.user?.status === "active"}>
            <Stack.Screen name="(tabs)" />
          </Stack.Protected>
        </Stack>
      )}

      <AppDialogs />
      <AppFeedback />
    </AppProviders>
  );
}

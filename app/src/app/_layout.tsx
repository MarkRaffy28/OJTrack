import "react-native-gesture-handler";
import "@/utils/array.utils";

import { useEffect, useRef, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { Stack, ThemeProvider, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { PaperProvider } from "react-native-paper";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";

import { api } from "@/api";
import { queryClient } from "@/api/queryClient";
import { AppUpdateDialog } from "@/components/ui/AppUpdateDialog";
import { Snackbar } from "@/components/ui/Snackbar";
import { getDatabase } from "@/database";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { useAttendanceSync } from "@/hooks/useAttendanceSync";
import { useTrackNavigation } from "@/hooks/useBackNavigation";
import { MandatoryUpdateScreen } from "@/screens/MandatoryUpdateScreen";
import { SplashScreen } from "@/screens/SplashScreen";

import { useAppStore } from "@/store/app.store";
import {
  useAuthSession,
  useAuthStore,
  useIsHydrated,
  useSetRedirectPath,
} from "@/store/auth.store";
import {
  useSnackbarVisible,
  useSnackbarType,
  useSnackbarMessage,
  useSnackbarDuration,
  useHideSnackbar,
} from "@/store/snackbar.store";
import { useSettingsStore, useTheme } from "@/store/settings.store";
import { useRootLayoutStyles } from "@/styles/rootLayout.styles";

const PUBLIC_ROUTES = [
  "/",
  "/onboarding",
  "/login",
  "/forgot-password",
  "/verify-email",
  "/complete-registration",
];

// React may replay effects in development. Keep app startup single-flight so
// replaying the root effect cannot duplicate network requests.
let appInitializationPromise: Promise<void> | null = null;

export default function RootLayout() {
  const theme = useTheme();
  const styles = useRootLayoutStyles();

  const isAuthHydrated = useIsHydrated();
  const session = useAuthSession();

  const snackbarVisible = useSnackbarVisible();
  const snackbarType = useSnackbarType();
  const snackbarMessage = useSnackbarMessage();
  const snackbarDuration = useSnackbarDuration();

  const hideSnackbar = useHideSnackbar();
  const {
    optionalUpdate,
    requiredUpdate,
    manualUpdateDialog,
    checkForUpdate,
    updateApp,
    closeUpdateDialog,
    dismissOptionalUpdate,
  } = useAppUpdate();

  const initializedRef = useRef(false);
  const loadedTemplatesForUserRef = useRef<number | null>(null);

  const [isDatabaseReady, setIsDatabaseReady] = useState(false);

  useEffect(() => {
    if (initializedRef.current) return;

    initializedRef.current = true;

    const initialize = async () => {
      try {
        await getDatabase();
        setIsDatabaseReady(true);
      } catch (error) {
        console.error("App initialization failed:", error);
      }

      await useAppStore.getState().hydrate();
      await useSettingsStore.getState().hydrate();
      await useAuthStore.getState().hydrate();

      await checkForUpdate();
    };

    appInitializationPromise ??= initialize().finally(() => {
      appInitializationPromise = null;
    });
  }, []);

  useEffect(() => {
    if (!isAuthHydrated || !session) return;

    const userId = session.user.id;

    if (loadedTemplatesForUserRef.current === userId) return;

    loadedTemplatesForUserRef.current = userId;

    api
      .getReportTemplates()
      .then((templates) => useSettingsStore.getState().setReportTemplates(templates))
      .catch(() => undefined);
  }, [isAuthHydrated, session?.user.id]);

  const studentId = session?.user?.role === "student" ? session.user.id : null;

  useAttendanceSync(studentId ?? null, isDatabaseReady);

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.rootView}>
        <PaperProvider theme={theme}>
          <BottomSheetModalProvider>
            <ThemeProvider value={styles.navTheme}>
              <QueryClientProvider client={queryClient}>
                <NavigationEffects />
                <StatusBar style={styles.statusBar.container} />

                {requiredUpdate ? (
                  <MandatoryUpdateScreen />
                ) : !isAuthHydrated ? (
                  <SplashScreen />
                ) : (
                  <>
                    <Stack
                      screenOptions={{
                        headerShown: false,
                      }}
                    >
                      <Stack.Protected guard={!session}>
                        <Stack.Screen name="(auth)" />
                      </Stack.Protected>

                      <Stack.Protected guard={session?.user?.status === "pre_activated"}>
                        <Stack.Screen name="complete-registration" />
                      </Stack.Protected>

                      <Stack.Protected guard={session?.user?.status === "active"}>
                        <Stack.Screen name="(tabs)" />
                      </Stack.Protected>
                    </Stack>

                    <AppUpdateDialog
                      visible={manualUpdateDialog}
                      onUpdate={updateApp}
                      onDismiss={closeUpdateDialog}
                    />
                  </>
                )}

                <Snackbar
                  visible={optionalUpdate}
                  type="info"
                  message="A new update is available."
                  duration={10000}
                  onDismiss={dismissOptionalUpdate}
                  action={{
                    label: "UPDATE",
                    textColor: "#FFFFFF",
                    onPress: updateApp,
                  }}
                />

                <Snackbar
                  visible={snackbarVisible}
                  type={snackbarType}
                  message={snackbarMessage}
                  duration={snackbarDuration}
                  onDismiss={hideSnackbar}
                />
              </QueryClientProvider>
            </ThemeProvider>
          </BottomSheetModalProvider>
        </PaperProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}

function NavigationEffects() {
  useTrackNavigation();

  const pathname = usePathname();
  const isAuthHydrated = useIsHydrated();
  const session = useAuthSession();
  const setRedirectPath = useSetRedirectPath();

  useEffect(() => {
    if (!isAuthHydrated || session) return;

    if (!PUBLIC_ROUTES.includes(pathname)) {
      setRedirectPath(pathname);
    }
  }, [isAuthHydrated, session, pathname, setRedirectPath]);

  return null;
}

import "react-native-gesture-handler";
import { useEffect, useState } from "react";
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
import { SplashScreen } from "@/components/ui/SplashScreen";
import { getDatabase } from "@/database";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { useAttendanceSync } from "@/hooks/useAttendanceSync";
import { useTrackNavigation } from "@/hooks/useBackNavigation";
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

export default function RootLayout() {
  useTrackNavigation();

  const theme = useTheme();
  const styles = useRootLayoutStyles();

  const isAuthHydrated = useIsHydrated();
  const pathname = usePathname();
  const session = useAuthSession();

  const snackbarVisible = useSnackbarVisible();
  const snackbarType = useSnackbarType();
  const snackbarMessage = useSnackbarMessage();
  const snackbarDuration = useSnackbarDuration();

  const hideSnackbar = useHideSnackbar();
  const setRedirectPath = useSetRedirectPath();

  const {
    optionalUpdate,
    requiredUpdate,
    manualUpdateDialog,
    checkForUpdate,
    openWebUrl,
    updateApp,
    closeUpdateDialog,
    dismissOptionalUpdate,
  } = useAppUpdate();

  const [isDatabaseReady, setIsDatabaseReady] = useState(false);

  useEffect(() => {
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

    initialize();
  }, []);

  useEffect(() => {
    if (!isAuthHydrated || session) return;

    if (!PUBLIC_ROUTES.includes(pathname)) {
      setRedirectPath(pathname);
    }
  }, [isAuthHydrated, session, pathname, setRedirectPath]);

  useEffect(() => {
    if (!isAuthHydrated || !session) return;

    api
      .getReportTemplates()
      .then((templates) => useSettingsStore.getState().setReportTemplates(templates))
      .catch(() => undefined);
  }, [isAuthHydrated, session]);
  
  const studentId = session?.user?.role === "student" ? session.user.id : null;

  useAttendanceSync(studentId ?? null, isDatabaseReady);

  if (!isAuthHydrated) {
    return <SplashScreen />;
  }

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.rootView}>
        <PaperProvider theme={theme}>
          <BottomSheetModalProvider>
            <ThemeProvider value={styles.navTheme}>
              <QueryClientProvider client={queryClient}>
                <StatusBar style={styles.statusBar.container} />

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

                    <Stack.Screen
                      name="camera"
                      options={{ presentation: "fullScreenModal" }}
                    />
                  </Stack.Protected>
                </Stack>

                <AppUpdateDialog
                  visible={requiredUpdate || manualUpdateDialog}
                  required={requiredUpdate}
                  onOpenWeb={openWebUrl}
                  onUpdate={updateApp}
                  onDismiss={closeUpdateDialog}
                />

                <Snackbar
                  visible={optionalUpdate}
                  type="info"
                  message="A new update is available."
                  position="top"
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

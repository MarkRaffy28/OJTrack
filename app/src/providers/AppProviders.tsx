import { ThemeProvider } from "expo-router";
import { PropsWithChildren } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { PaperProvider } from "react-native-paper";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { QueryClientProvider } from "@tanstack/react-query";

import { queryClient } from "@/api/queryClient";
import { useTheme } from "@/store/settings.store";
import { useRootLayoutStyles } from "@/styles/rootLayout.styles";

export function AppProviders({ children }: PropsWithChildren) {
  const theme = useTheme();
  const styles = useRootLayoutStyles();

  return (
    <SafeAreaProvider>
      <GestureHandlerRootView style={styles.rootView}>
        <PaperProvider theme={theme}>
          <BottomSheetModalProvider>
            <ThemeProvider value={styles.navTheme}>
              <QueryClientProvider client={queryClient}>
                {children}
              </QueryClientProvider>
            </ThemeProvider>
          </BottomSheetModalProvider>
        </PaperProvider>
      </GestureHandlerRootView>
    </SafeAreaProvider>
  );
}
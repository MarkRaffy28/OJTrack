import { useEffect } from "react";
import { ScrollView, StyleSheet, View, BackHandler } from "react-native";
import { Button, Icon, Surface, Text } from "react-native-paper";

import { AppView } from "@/components/ui/AppView";
import { LiquidProgressBar } from "@/components/ui/LiquidProgressBar";
import { SafeView } from "@/components/ui/SafeView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppUpdate } from "@/hooks/useAppUpdate"; 
import { useAppStore } from "@/store/app.store";
import { useTheme } from "@/store/settings.store";

export function MandatoryUpdateScreen() {
  const { latestVersion, latestDownloadUrl, releaseNotes } = useAppStore();
  const { downloading, downloadProgress, updateApp, cancelDownload } = useAppUpdate();

  const theme = useTheme();

  const progress = Math.min(100, Math.max(0, downloadProgress));

  // Prevent Android hardware back while downloading
  useEffect(() => {
    if (!downloading) return;

    const subscription = BackHandler.addEventListener("hardwareBackPress", () => true);

    return () => subscription.remove();
  }, [downloading]);

  const handleExit = () => {
    if (downloading) return;

    BackHandler.exitApp();
  };

  return (
    <SafeView edges={["bottom"]}>  
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        scrollEnabled={!downloading}
      >
        <AppView>
          <View style={styles.body}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: theme.colors.primaryContainer,
                },
              ]}
            >
              <Icon
                source={downloading ? "download" : "cellphone-arrow-down"}
                size={ICON_SIZES["4xl"]}
                color={theme.colors.onPrimaryContainer}
              />
            </View>

            <Text variant="headlineSmall" style={styles.centerText}>
              {downloading ? "Downloading Update" : "Update Required"}
            </Text>

            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              {downloading
                ? `Downloading OJTrack v${latestVersion}...`
                : `A new version of OJTrack (v${latestVersion}) is available.`}
            </Text>

            {!!releaseNotes && !downloading && (
              <Surface elevation={1} style={styles.notes}>
                <Text variant="titleSmall">What's new</Text>

                <Text
                  variant="bodySmall"
                  style={{
                    color: theme.colors.onSurfaceVariant,
                  }}
                >
                  {releaseNotes}
                </Text>
              </Surface>
            )}

            {downloading && (
              <Surface elevation={1} style={styles.progressContainer}>
                <View style={styles.progressHeader}>
                  <Text variant="bodyMedium">Download progress</Text>

                  <Text variant="bodyMedium" style={styles.percentage}>
                    {progress}%
                  </Text>
                </View>

                <LiquidProgressBar
                  progress={progress / 100}
                  color={theme.colors.primary}
                  style={styles.progressBar}
                />

                <Text
                  variant="bodySmall"
                  style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
                >
                  Please keep the app open while downloading.
                </Text>
              </Surface>
            )}
          </View>

          <View style={styles.actions}>
            {!!latestDownloadUrl && (
              <Button
                mode="contained"
                icon="download"
                onPress={updateApp}
                disabled={downloading}
                loading={downloading}
              >
                {downloading ? `Downloading ${progress}%` : "Update Now"}
              </Button>
            )}

            {downloading && (
              <Button
                mode="outlined"
                icon="close"
                textColor={theme.colors.error}
                onPress={cancelDownload}
              >
                Cancel Download
              </Button>
            )}

            {!downloading && <Button onPress={handleExit}>Exit App</Button>}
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
  body: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingVertical: 24,
  },
  iconCircle: {
    width: 112,
    height: 112,
    borderRadius: 56,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  centerText: {
    textAlign: "center",
  },
  notes: {
    alignSelf: "stretch",
    borderRadius: 32,
    padding: 20,
    gap: 8,
    marginTop: 12,
  },
  progressContainer: {
    alignSelf: "stretch",
    borderRadius: 16,
    padding: 20,
    gap: 14,
    marginTop: 12,
  },
  progressHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  percentage: {
    fontWeight: "bold",
  },
  progressBar: {
    height: 8,
    borderRadius: 8,
  },
  actions: {
    gap: 8,
  },
});

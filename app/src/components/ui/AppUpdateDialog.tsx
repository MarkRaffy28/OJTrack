import { StyleSheet, View } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppStore } from "@/store/app.store";
import { useTheme } from "@/store/settings.store";
import { LiquidProgressBar } from "./LiquidProgressBar";

type Props = {
  visible: boolean;
  downloading: boolean;
  downloadProgress: number;
  onUpdate: () => void;
  onCancel: () => void;
  onDismiss: () => void;
};

export function AppUpdateDialog({
  visible,
  downloading,
  downloadProgress,
  onUpdate,
  onCancel,
  onDismiss,
}: Props) {
  const theme = useTheme();

  const { latestVersion, latestDownloadUrl, releaseNotes } = useAppStore();

  const progress = Math.min(100, Math.max(0, downloadProgress));

  const handleDismiss = () => {
    if (downloading) return;
    onDismiss();
  };

  return (
    <Portal>
      <Dialog
        visible={visible}
        onDismiss={handleDismiss}
        dismissable={!downloading}
        dismissableBackButton={!downloading}
      >
        <Dialog.Icon
          icon={downloading ? "download" : "cellphone-arrow-down"}
          size={ICON_SIZES["2xl"]}
          color={theme.colors.primary}
        />

        <Dialog.Title style={styles.centerText}>
          {downloading ? "Downloading Update" : "Update Available"}
        </Dialog.Title>

        <Dialog.Content style={styles.content}>
          <Text variant="bodyMedium" style={styles.centerText}>
            {downloading
              ? `Downloading OJTrack v${latestVersion}...`
              : `A new version of OJTrack (v${latestVersion}) is available.`}
          </Text>

          {!!releaseNotes && !downloading && (
            <Text
              variant="bodySmall"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              {releaseNotes}
            </Text>
          )}

          {downloading && (
            <View style={styles.progressContainer}>
              <View style={styles.progressHeader}>
                <Text variant="bodySmall">Download progress</Text>

                <Text variant="bodySmall" style={styles.percentage}>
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
                style={[styles.progressHint, { color: theme.colors.onSurfaceVariant }]}
              >
                Please keep the app open while downloading.
              </Text>
            </View>
          )}
        </Dialog.Content>

        <Dialog.Actions style={styles.actions}>
          {!downloading && <Button onPress={handleDismiss}>Later</Button>}

          {!downloading && !!latestDownloadUrl?.trim() && (
            <Button mode="contained" icon="download" onPress={onUpdate}>
              Update Now
            </Button>
          )}

          {downloading && (
            <Button
              mode="outlined"
              textColor={theme.colors.error}
              icon="close"
              onPress={onCancel}
            >
              Cancel Download
            </Button>
          )}
        </Dialog.Actions>
      </Dialog>
    </Portal>
  );
}

const styles = StyleSheet.create({
  centerText: {
    textAlign: "center",
  },
  content: {
    gap: 12,
  },
  actions: {
    justifyContent: "center",
    gap: 8,
  },
  progressContainer: {
    marginTop: 12,
    gap: 10,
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
  progressHint: {
    textAlign: "center",
  },
});

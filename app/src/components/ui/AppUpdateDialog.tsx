import { BackHandler, StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppStore } from "@/store/app.store";
import { useTheme } from "@/store/settings.store";

type Props = {
  visible: boolean;
  required: boolean;

  onOpenWeb: () => void;
  onUpdate: () => void;
  onDismiss: () => void;
};

export function AppUpdateDialog({
  visible,
  required,
  onOpenWeb,
  onUpdate,
  onDismiss,
}: Props) {
  const theme = useTheme();
  const { latestVersion, downloadUrl, releaseNotes } = useAppStore();

  return (
    <Portal>
      <Dialog visible={visible} dismissable={!required} onDismiss={onDismiss}>
        <Dialog.Icon
          icon={required ? "alert-circle-outline" : "cellphone-arrow-down"}
          size={ICON_SIZES["2xl"]}
          color={required ? theme.colors.error : theme.colors.primary}
        />

        <Dialog.Title style={styles.centerText}>
          {required ? "Update Required" : "Update Available"}
        </Dialog.Title>

        <Dialog.Content style={styles.content}>
          <Text variant="bodyMedium" style={styles.centerText}>
            {required
              ? "You must update OJTrack before continuing."
              : `A new version of OJTrack (v${latestVersion}) is available.`}
          </Text>

          {!!releaseNotes && (
            <Text
              variant="bodySmall"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              {releaseNotes}
            </Text>
          )}

          {required && (
            <>
              <Text
                variant="bodyMedium"
                style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
              >
                Or use the web version to continue using the app.
              </Text>

              <Button mode="outlined" icon="web" onPress={onOpenWeb}>
                Web Version
              </Button>
            </>
          )}
        </Dialog.Content>

        <Dialog.Actions style={styles.actions}>
          {!required && <Button onPress={onDismiss}>Later</Button>}
          {required && <Button onPress={() => BackHandler.exitApp()}>Exit App</Button>}

          <Button
            mode="contained"
            icon="download"
            onPress={onUpdate}
            disabled={!downloadUrl}
          >
            Update Now
          </Button>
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
});

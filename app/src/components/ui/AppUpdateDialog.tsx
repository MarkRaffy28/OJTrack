import { StyleSheet } from "react-native";
import { Button, Dialog, Portal, Text } from "react-native-paper";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppStore } from "@/store/app.store";
import { useTheme } from "@/store/settings.store";

type Props = {
  visible: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
};

export function AppUpdateDialog({ visible, onUpdate, onDismiss }: Props) {
  const theme = useTheme();
  const { latestVersion, latestDownloadUrl, releaseNotes } = useAppStore();

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onDismiss}>
        <Dialog.Icon
          icon="cellphone-arrow-down"
          size={ICON_SIZES["2xl"]}
          color={theme.colors.primary}
        />

        <Dialog.Title style={styles.centerText}>Update Available</Dialog.Title>

        <Dialog.Content style={styles.content}>
          <Text variant="bodyMedium" style={styles.centerText}>
            A new version of OJTrack (v{latestVersion}) is available.
          </Text>

          {!!releaseNotes && (
            <Text
              variant="bodySmall"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              {releaseNotes}
            </Text>
          )}
        </Dialog.Content>

        <Dialog.Actions style={styles.actions}>
          <Button onPress={onDismiss}>Later</Button>

          {!!latestDownloadUrl && (
            <Button mode="contained" icon="download" onPress={onUpdate}>
              Update Now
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
});

import { ScrollView, StyleSheet, View } from "react-native";
import { Button, Icon, Surface, Text } from "react-native-paper";
import { router } from "expo-router";

import { AppView } from "@/components/ui/AppView";
import { SafeView } from "@/components/ui/SafeView";
import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { useAppStore } from "@/store/app.store";
import { useTheme } from "@/store/settings.store";

export function MandatoryUpdateScreen() {
  const { latestVersion, latestDownloadUrl, releaseNotes } = useAppStore();
  const { updateApp } = useAppUpdate();

  const theme = useTheme();

  return (
    <SafeView>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <AppView>
          <View style={styles.body}>
            <View
              style={[
                styles.iconCircle,
                { backgroundColor: theme.colors.primaryContainer },
              ]}
            >
              <Icon
                source="cellphone-arrow-down"
                size={ICON_SIZES["4xl"]}
                color={theme.colors.onPrimaryContainer}
              />
            </View>

            <Text variant="headlineSmall" style={styles.centerText}>
              Update Available
            </Text>

            <Text
              variant="bodyMedium"
              style={[styles.centerText, { color: theme.colors.onSurfaceVariant }]}
            >
              A new version of OJTrack (v{latestVersion}) is available.
            </Text>

            {!!releaseNotes && (
              <Surface elevation={1} style={styles.notes}>
                <Text variant="titleSmall">What's new</Text>

                <Text
                  variant="bodySmall"
                  style={{ color: theme.colors.onSurfaceVariant }}
                >
                  {releaseNotes}
                </Text>
              </Surface>
            )}
          </View>

          <View style={styles.actions}>
            {!!latestDownloadUrl && (
              <Button mode="contained" icon="download" onPress={updateApp}>
                Update Now
              </Button>
            )}

            <Button onPress={() => router.back()}>Later</Button>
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
  actions: {
    gap: 8,
  },
});

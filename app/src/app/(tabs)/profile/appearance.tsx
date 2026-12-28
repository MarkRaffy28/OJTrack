import { ScrollView, View } from "react-native";
import { Appbar, List, Switch, Tooltip } from "react-native-paper";

import { AppView } from "@/components/ui/AppView";
import { SafeView } from "@/components/ui/SafeView";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useResetTheme, useSetMode, useTheme } from "@/store/settings.store";

export default function AppearanceScreen() {
  const theme = useTheme();
  const { goBack } = useBackNavigation();

  const setMode = useSetMode();
  const resetTheme = useResetTheme();

  const isDark = theme.dark;

  const toggleTheme = () => {
    void setMode(isDark ? "light" : "dark");
  };

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/profile")} />
        <Appbar.Content title="Appearance" />

        <Tooltip title="Reset Theme">
          <Appbar.Action icon="restart" onPress={() => void resetTheme()} />
        </Tooltip>
      </Appbar.Header>

      <ScrollView>
        <AppView>
          <List.Section>
            <List.Subheader>Theme Mode</List.Subheader>

            <List.Item
              title="Dark Mode"
              onPress={toggleTheme}
              right={() => (
                <View pointerEvents="none">
                  <Switch value={isDark} />
                </View>
              )}
            />
          </List.Section>
        </AppView>
      </ScrollView>
    </SafeView>
  );
}

import { Pressable, StyleSheet, View } from "react-native";
import { Icon } from "react-native-paper";
import { BottomTabBarButtonProps } from "expo-router/js-tabs";
import { useNavigationState } from "expo-router/react-navigation";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useTheme } from "@/store/settings.store";

export function QRTabButton({ onPress }: BottomTabBarButtonProps) {
  const theme = useTheme();

  const focused = useNavigationState((state) => {
    const activeRoute = state?.routes[state.index];
    return activeRoute?.name === "qr";
  });

  return (
    <View style={[styles.wrapper, { backgroundColor: theme.colors.elevation.level2 }]}>
      <Pressable
        onPress={onPress}
        style={[
          styles.button,
          {
            backgroundColor: focused
              ? theme.colors.primaryContainer
              : theme.colors.primary,
          },
        ]}
      >
        <Icon
          source="qrcode-scan"
          size={ICON_SIZES.xl}
          color={focused ? theme.colors.onPrimaryContainer : theme.colors.onPrimary}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    padding: 8,
    alignSelf: "center",
    marginTop: -28,
    borderRadius: "50%",
  },

  button: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    elevation: 3,
  },
});

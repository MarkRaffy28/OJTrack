import { StyleSheet, TextStyle, ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "@/store/settings.store";
import { SnackbarPosition } from ".";

type SnackbarType = "success" | "error" | "warning" | "info";

export const useSnackbarStyles = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const colorMap = {
    success: {
      background: theme.colors.successContainer,
      text: theme.colors.onSuccessContainer,
    },
    error: {
      background: theme.colors.errorContainer,
      text: theme.colors.onErrorContainer,
    },
    warning: {
      background: theme.colors.warningContainer,
      text: theme.colors.onWarningContainer,
    },
    info: {
      background: theme.colors.infoContainer,
      text: theme.colors.onInfoContainer,
    },
  };

  const styles = StyleSheet.create({
    content: {
      flexDirection: "row",
      alignItems: "center",
    },
    innerContainer: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
    },
  });

  return {
    innerContainer: styles.innerContainer,

    wrapper: (position: SnackbarPosition): ViewStyle =>
      position === "top"
        ? { top: insets.top, bottom: undefined }
        : { bottom: insets.bottom, top: undefined },

    container: (type: SnackbarType): ViewStyle => ({
      backgroundColor: colorMap[type].background,
    }),

    content: (type: SnackbarType): ViewStyle => ({
      ...styles.content,
      backgroundColor: colorMap[type].background,
    }),

    iconColor: (type: SnackbarType): string => colorMap[type].text,

    snackbarTheme: (type: SnackbarType) => ({
      colors: {
        inverseOnSurface: colorMap[type].text,
      },
    }),

    children: (type: SnackbarType): TextStyle => ({
      color: colorMap[type].text,
      marginLeft: 8,
    }),
  };
};

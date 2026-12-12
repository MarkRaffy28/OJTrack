import { StyleSheet } from "react-native";
import { useTheme } from "@/store/settings.store";

export const useDialogStyles = () => {
  const theme = useTheme();

  const styles = StyleSheet.create({
    title: {
      textAlign: "center",
    },

    actions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 8,
    },
  });

  return {
    ...styles,

    button: (destructive = false) => ({
      buttonColor: destructive ? theme.colors.errorContainer : undefined,
      textColor: destructive ? theme.colors.error : undefined,
    }),
  };
};

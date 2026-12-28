import { StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/store/settings.store";
import { ICON_SIZES } from "@/constants/icons.constants";
import { PlaceholderType } from "./index";

export const useStatusPlaceholderStyles = (compact = false) => {
  const theme = useTheme();
  const badgeSize = compact ? 56 : 80;

  const colorMap: Record<PlaceholderType, { badge: string; icon: string }> = {
    empty: {
      badge: theme.colors.surfaceVariant,
      icon: theme.colors.onSurfaceVariant,
    },
    error: {
      badge: theme.colors.errorContainer,
      icon: theme.colors.onErrorContainer,
    },
    warning: {
      badge: theme.colors.warningContainer,
      icon: theme.colors.onWarningContainer,
    },
    info: {
      badge: theme.colors.infoContainer,
      icon: theme.colors.onInfoContainer,
    },
    success: {
      badge: theme.colors.successContainer,
      icon: theme.colors.onSuccessContainer,
    },
    offline: {
      badge: theme.colors.secondaryContainer,
      icon: theme.colors.onSecondaryContainer,
    },
    loading: {
      badge: theme.colors.primaryContainer,
      icon: theme.colors.onPrimaryContainer,
    },
  };

  const styles = StyleSheet.create({
    container: {
      flexGrow: compact ? 0 : 1,
      flexShrink: compact ? 0 : 1,
      flexBasis: compact ? "auto" : 0,
      alignItems: "center",
      justifyContent: "center",
      width: "100%",
      paddingHorizontal: 24,
      paddingVertical: compact ? 16 : 40,
    },
    badge: {
      width: badgeSize,
      height: badgeSize,
      borderRadius: badgeSize / 2,
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      marginTop: compact ? 16 : 28,
      textAlign: "center",
      fontWeight: "bold",
      color: theme.colors.onSurface,
    },
    description: {
      marginTop: 8,
      width: "100%",
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
    },
    action: {
      marginTop: 24,
    },
  });

  const { badge, ...rest } = styles;

  return {
    ...rest,

    badge: (type: PlaceholderType): ViewStyle[] => [
      styles.badge,
      { backgroundColor: colorMap[type].badge },
    ],

    iconColor: (type: PlaceholderType): string => colorMap[type].icon,

    iconSize: compact ? ICON_SIZES.xl : ICON_SIZES["3xl"],
  };
};

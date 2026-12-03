import { StyleSheet, ViewStyle } from "react-native";
import { useTheme } from "@/store/settings.store";
import { CONTENT_MAX_WIDTH } from "@/constants/responsive.constants";
import { ICON_SIZES } from "@/constants/icons.constants";
import { PlaceholderType } from "./index";

const iconMap = {
  empty: "text-box-outline",
  error: "alert-circle-outline",
  warning: "alert-outline",
  info: "information-outline",
  success: "check-circle-outline",
};

const BADGE_SIZE = 80;

export const useStatusPlaceholderStyles = (compact = false) => {
  const theme = useTheme();
  const badgeSize = compact ? 56 : 80;

  const colorMap = {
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
  };

  const styles = StyleSheet.create({
    container: {
      flex: compact ? 0 : 1,
      alignItems: "center",
      justifyContent: "center",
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
      maxWidth: CONTENT_MAX_WIDTH,
      textAlign: "center",
      color: theme.colors.onSurfaceVariant,
    },
    action: {
      marginTop: 24,
    },
  });

  return {
    container: styles.container,
    title: styles.title,
    description: styles.description,
    action: styles.action,

    badge: (type: PlaceholderType): ViewStyle[] => [
      styles.badge,
      { backgroundColor: colorMap[type].badge },
    ],

    iconColor: (type: PlaceholderType): string => colorMap[type].icon,

    icon: (type: PlaceholderType) => iconMap[type],

    iconSize: compact ? ICON_SIZES.xl : ICON_SIZES["3xl"],
  };
};

import { StyleSheet, TextStyle, ViewStyle } from "react-native";

import { useTheme } from "@/store/settings.store";
import { Props as TabsProps } from "./index";

type TabsStyleProps = Pick<TabsProps, "mode">;

const DISABLED_OPACITY = 0.38;

export const useTabsStyles = ({ mode = "fixed" }: TabsStyleProps) => {
  const theme = useTheme();
  const isScrollable = mode === "scrollable";

  const labelColor = (selected: boolean) =>
    selected ? theme.colors.primary : theme.colors.onSurfaceVariant;

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },

    bar: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.colors.outlineVariant,
      backgroundColor: theme.colors.surface,
    },

    row: {
      flexDirection: "row",
      width: isScrollable ? undefined : "100%",
    },

    tabWrapper: {
      flex: isScrollable ? undefined : 1,
      minWidth: isScrollable ? 90 : undefined,
    },

    tab: {
      height: 48,
      justifyContent: "center",
      paddingHorizontal: 16,
    },

    tabContent: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },

    indicator: {
      position: "absolute",
      left: 0,
      bottom: 0,
      height: 3,
      borderRadius: 3,
      backgroundColor: theme.colors.primary,
    },

    viewport: {
      flex: 1,
      overflow: "hidden",
    },

    pages: {
      flex: 1,
      flexDirection: "row",
    },
  });

  const { tab, ...rest } = styles;

  return {
    ...rest,

    labelColor,

    label: (selected: boolean): TextStyle => ({
      color: labelColor(selected),
    }),

    tab: (disabled: boolean): ViewStyle => ({
      ...tab,
      opacity: disabled ? DISABLED_OPACITY : 1,
    }),

    page: (width: number): ViewStyle => ({
      width,
    }),
  };
};

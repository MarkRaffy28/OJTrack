import { useMemo } from "react";
import { StyleSheet, ViewStyle } from "react-native";

import { QR_TAB_BOTTOM_INSET } from "@/constants/layout.constants";
import { CONTENT_MAX_WIDTH } from "@/constants/responsive.constants";
import { useTheme } from "@/store/settings.store";

export const useAppStyles = () => {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeView: {
          flex: 1,
          backgroundColor: theme.colors.background,
        },

        appView: {
          flex: 1,
          padding: 12,
          width: "100%",
          maxWidth: CONTENT_MAX_WIDTH,
          alignSelf: "center",
        },

        fab: {
          position: "absolute",
          right: 16,
          bottom: 35,
        },

        listSubheaderContainer: {
          fontWeight: "bold",
        },
      }),
    [theme],
  );

  const { appView, listSubheaderContainer, ...rest } = styles;

  return {
    ...rest,

    appView: (bottomInset = false): ViewStyle => ({
      ...appView,
      paddingBottom: bottomInset ? QR_TAB_BOTTOM_INSET : 0,
    }),

    list: {
      subheader: {
        container: listSubheaderContainer,
      },
    },
  };
};

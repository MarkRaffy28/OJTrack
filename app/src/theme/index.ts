import { MD3DarkTheme, MD3LightTheme } from "react-native-paper";
import {
  argbFromHex,
  hexFromArgb,
  Hct,
  SchemeTonalSpot,
} from "@material/material-color-utilities";

import { COLORS, SEMANTIC_COlORS } from "@/constants/colors.constants";
import { AppTheme } from "@/types/theme.types";
import { createPalette } from "./palette";

const createDynamicScheme = (sourceHex: string, mode: "light" | "dark") =>
  new SchemeTonalSpot(Hct.fromInt(argbFromHex(sourceHex)), mode === "dark", 0);

export const createTheme = (mode: "light" | "dark"): AppTheme => {
  const scheme = createDynamicScheme(COLORS.BRAND, mode);

  const semanticSchemes = Object.fromEntries(
    Object.entries(SEMANTIC_COlORS).map(([key, hex]) => [
      key,
      createDynamicScheme(hex, mode),
    ]),
  );

  const base = mode === "light" ? MD3LightTheme : MD3DarkTheme;

  return {
    ...base,

    colors: {
      ...base.colors,

      primary: hexFromArgb(scheme.primary),
      onPrimary: hexFromArgb(scheme.onPrimary),
      primaryContainer: hexFromArgb(scheme.primaryContainer),
      onPrimaryContainer: hexFromArgb(scheme.onPrimaryContainer),

      secondary: hexFromArgb(scheme.secondary),
      onSecondary: hexFromArgb(scheme.onSecondary),
      secondaryContainer: hexFromArgb(scheme.secondaryContainer),
      onSecondaryContainer: hexFromArgb(scheme.onSecondaryContainer),

      tertiary: hexFromArgb(scheme.tertiary),
      onTertiary: hexFromArgb(scheme.onTertiary),
      tertiaryContainer: hexFromArgb(scheme.tertiaryContainer),
      onTertiaryContainer: hexFromArgb(scheme.onTertiaryContainer),

      error: hexFromArgb(scheme.error),
      onError: hexFromArgb(scheme.onError),
      errorContainer: hexFromArgb(scheme.errorContainer),
      onErrorContainer: hexFromArgb(scheme.onErrorContainer),

      background: hexFromArgb(scheme.background),
      onBackground: hexFromArgb(scheme.onBackground),

      surface: hexFromArgb(scheme.surface),
      onSurface: hexFromArgb(scheme.onSurface),

      surfaceVariant: hexFromArgb(scheme.surfaceVariant),
      onSurfaceVariant: hexFromArgb(scheme.onSurfaceVariant),

      outline: hexFromArgb(scheme.outline),
      outlineVariant: hexFromArgb(scheme.outlineVariant),

      inverseSurface: hexFromArgb(scheme.inverseSurface),
      inverseOnSurface: hexFromArgb(scheme.inverseOnSurface),
      inversePrimary: hexFromArgb(scheme.inversePrimary),

      success: hexFromArgb(semanticSchemes.success.primary),
      onSuccess: hexFromArgb(semanticSchemes.success.onPrimary),
      successContainer: hexFromArgb(semanticSchemes.success.primaryContainer),
      onSuccessContainer: hexFromArgb(semanticSchemes.success.onPrimaryContainer),

      warning: hexFromArgb(semanticSchemes.warning.primary),
      onWarning: hexFromArgb(semanticSchemes.warning.onPrimary),
      warningContainer: hexFromArgb(semanticSchemes.warning.primaryContainer),
      onWarningContainer: hexFromArgb(semanticSchemes.warning.onPrimaryContainer),

      info: hexFromArgb(semanticSchemes.info.primary),
      onInfo: hexFromArgb(semanticSchemes.info.onPrimary),
      infoContainer: hexFromArgb(semanticSchemes.info.primaryContainer),
      onInfoContainer: hexFromArgb(semanticSchemes.info.onPrimaryContainer),

      palette: createPalette(mode),

      shadow: "#000000",
      scrim: "#000000",
    },
  };
};

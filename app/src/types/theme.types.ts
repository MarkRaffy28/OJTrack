import type { MD3Theme } from "react-native-paper";
import { MaterialColorName, Shade } from "./color.types";

export type PaletteOptions = {
  lightShade?: Shade;
  darkShade?: Shade;
};

export type PaletteColor = {
  (): string;
  (shade: Shade): string;
  (lightShade: Shade, darkShade: Shade): string;
  (options: { lightShade?: Shade; darkShade?: Shade }): string;
};

export type ColorPalette = {
  [K in MaterialColorName]: PaletteColor;
};

export type CustomColors = MD3Theme["colors"] & {
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;

  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;

  info: string;
  onInfo: string;
  infoContainer: string;
  onInfoContainer: string;

  palette: ColorPalette;
};

export type AppTheme = Omit<MD3Theme, "colors"> & {
  colors: CustomColors;
};

export type ThemeMode = "system" | "light" | "dark";

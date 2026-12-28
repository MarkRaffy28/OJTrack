import { DARK_SHADE, LIGHT_SHADE, MATERIAL_COLORS } from "@/constants/colors.constants";
import { MaterialColorName, Shade } from "@/types/color.types";
import { ColorPalette, PaletteColor } from "@/types/theme.types";

export const createPalette = (mode: "light" | "dark"): ColorPalette => {
  return Object.fromEntries(
    (Object.keys(MATERIAL_COLORS) as MaterialColorName[]).map((key) => {
      const scale = MATERIAL_COLORS[key];

      const color = ((
        shadeOrOptions?: Shade | { lightShade?: Shade; darkShade?: Shade },
        darkShade?: Shade,
      ) => {
        const light =
          typeof shadeOrOptions === "number"
            ? shadeOrOptions
            : (shadeOrOptions?.lightShade ?? LIGHT_SHADE);

        const dark =
          typeof shadeOrOptions === "number"
            ? (darkShade ?? shadeOrOptions)
            : (shadeOrOptions?.darkShade ?? DARK_SHADE);

        return scale[mode === "light" ? light : dark];
      }) as PaletteColor;

      return [key, color];
    }),
  ) as ColorPalette;
};

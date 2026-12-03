import { Appearance } from "react-native";
import { create } from "zustand";

import { ReportTemplates } from "@/schemas/report.schema";
import { SettingsStorage } from "@/storage/settings.storage";
import { createTheme } from "@/theme";
import { AppTheme, ThemeMode } from "@/types/theme.types";

type SettingsState = {
  mode: ThemeMode;
  theme: AppTheme;
  reportTemplates: ReportTemplates;
  hasSeenOnboarding: boolean;
};

type SettingsActions = {
  setMode: (mode: ThemeMode) => Promise<void>;
  setHasSeenOnboarding: (value: boolean) => Promise<void>;

  hydrate: () => Promise<void>;
  reset: () => Promise<void>;
  setReportTemplates: (reportTemplates: ReportTemplates) => void;
};

type SettingsStore = SettingsState & SettingsActions;

const DEFAULT_MODE: ThemeMode = "system";
const DEFAULT_HAS_SEEN_ONBOARDING = false;
const EMPTY_TEMPLATES: ReportTemplates = {
  daily: null,
  weekly: null,
  monthly: null,
  terminal: null,
};

const resolveMode = (mode: ThemeMode): "light" | "dark" => {
  if (mode !== "system") return mode;

  const system = Appearance.getColorScheme() ?? "light";

  return system === "dark" ? "dark" : "light";
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  mode: DEFAULT_MODE,
  theme: createTheme(resolveMode(DEFAULT_MODE)),
  reportTemplates: EMPTY_TEMPLATES,
  hasSeenOnboarding: DEFAULT_HAS_SEEN_ONBOARDING,
  setReportTemplates: (reportTemplates) => set({ reportTemplates }),

  setMode: async (mode) => {
    await SettingsStorage.setThemeMode(mode);

    set({
      mode,
      theme: createTheme(resolveMode(mode)),
    });
  },

  setHasSeenOnboarding: async (value) => {
    await SettingsStorage.setHasSeenOnboarding(value);
    set({ hasSeenOnboarding: value });
  },

  hydrate: async () => {
    const [mode, hasSeenOnboarding] = await Promise.all([
      SettingsStorage.getThemeMode(),
      SettingsStorage.getHasSeenOnboarding(),
    ]);

    set({
      mode,
      theme: createTheme(resolveMode(mode)),
      hasSeenOnboarding,
    });
  },

  reset: async () => {
    await SettingsStorage.clear();

    set({
      mode: DEFAULT_MODE,
      theme: createTheme(resolveMode(DEFAULT_MODE)),
    });
  },
}));

export const useMode = () => useSettingsStore((s) => s.mode);
export const useTheme = () => useSettingsStore((s) => s.theme);

export const useSetMode = () => useSettingsStore((s) => s.setMode);
export const useHasSeenOnboarding = () => useSettingsStore((s) => s.hasSeenOnboarding);
export const useSetHasSeenOnboarding = () => useSettingsStore((s) => s.setHasSeenOnboarding);
export const useResetTheme = () => useSettingsStore((s) => s.reset);
export const useReportTemplates = () => useSettingsStore((s) => s.reportTemplates);

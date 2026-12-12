import AsyncStorage from "@react-native-async-storage/async-storage";
import { ThemeMode } from "@/types/theme.types";

const KEYS = {
  THEME_MODE: "theme_mode",
  HAS_SEEN_ONBOARDING: "has_seen_onboarding",
};

export const SettingsStorage = {
  getThemeMode: async () =>
    ((await AsyncStorage.getItem(KEYS.THEME_MODE)) as ThemeMode) ?? "system",

  getHasSeenOnboarding: async () =>
    (await AsyncStorage.getItem(KEYS.HAS_SEEN_ONBOARDING)) === "true",

  setThemeMode: async (mode: ThemeMode) =>
    AsyncStorage.setItem(KEYS.THEME_MODE, mode),

  setHasSeenOnboarding: async (seen: boolean) =>
    AsyncStorage.setItem(KEYS.HAS_SEEN_ONBOARDING, String(seen)),

  clear: async () => AsyncStorage.multiRemove([KEYS.THEME_MODE, KEYS.HAS_SEEN_ONBOARDING]),
};

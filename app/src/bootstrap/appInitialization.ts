import { getDatabase } from "@/database";
import { useAppStore } from "@/store/app.store";
import { useAuthStore } from "@/store/auth.store";
import { useSettingsStore } from "@/store/settings.store";

let initializationPromise: Promise<void> | null = null;

export function initializeApp(onDatabaseReady?: () => void) {
  if (!initializationPromise) {
    initializationPromise = (async () => {
      await getDatabase();

      onDatabaseReady?.();

      await useAppStore.getState().hydrate();
      await useSettingsStore.getState().hydrate();
      await useAuthStore.getState().hydrate();
    })().finally(() => {
      initializationPromise = null;
    });
  }

  return initializationPromise;
}
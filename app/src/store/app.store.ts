import Constants from "expo-constants";
import { create } from "zustand";

import { AppStorage } from "@/storage/app.storage";

type AppUpdateInfo = {
  latestVersion: string;
  latestBuild: number;
  minimumVersion: string;
  minimumBuild: number;
  latestDownloadUrl: string | null;
  availableDownloadUrl: string | null;
  webUrl: string | null;
  releaseNotes: string | null;
};

type AppState = {
  // Application information
  version: string;
  buildNumber: number | null;
  apiUrl: string;
  offlineAttendanceAvailable: boolean;
  offlineAttendanceSyncing: boolean;

  // Server time synchronization
  serverTime: number | null;
  serverTimeSyncedAt: number | null;

  // Update information
  latestVersion: string | null;
  latestBuild: number | null;
  minimumVersion: string | null;
  minimumBuild: number | null;
  latestDownloadUrl: string | null;
  availableDownloadUrl: string | null;
  webUrl: string | null;
  releaseNotes: string | null;
  optionalUpdate: boolean;
  requiredUpdate: boolean;
  manualUpdateDialog: boolean;
};

type AppActions = {
  setApiUrl: (apiUrl: string) => Promise<void>;
  setOfflineAttendanceAvailable: (available: boolean) => void;
  setOfflineAttendanceSyncing: (syncing: boolean) => void;
  setServerTime: (serverTime: string) => void;
  setUpdateInfo: (info: AppUpdateInfo) => Promise<void>;
  setOptionalUpdate: (optionalUpdate: boolean) => void;
  setRequiredUpdate: (requiredUpdate: boolean) => void;
  setManualUpdateDialog: (manualUpdateDialog: boolean) => void;
  clearUpdateInfo: () => void;

  hydrate: () => Promise<void>;
  reset: () => Promise<void>;
};

type AppStore = AppState & AppActions;

const DEFAULT_API_URL = process.env.EXPO_PUBLIC_API_URL ?? "";

const INITIAL_STATE: AppState = {
  version: Constants.expoConfig?.version ?? "1.0.0",
  buildNumber: Constants.expoConfig?.android?.versionCode ?? null,

  apiUrl: DEFAULT_API_URL,
  offlineAttendanceAvailable: false,
  offlineAttendanceSyncing: false,

  serverTime: null,
  serverTimeSyncedAt: null,

  latestVersion: null,
  latestBuild: null,
  minimumVersion: null,
  minimumBuild: null,
  webUrl: null,
  latestDownloadUrl: null,
  availableDownloadUrl: null,
  releaseNotes: null,
  optionalUpdate: false,
  requiredUpdate: false,
  manualUpdateDialog: false,
};

export const useAppStore = create<AppStore>((set) => ({
  ...INITIAL_STATE,

  setApiUrl: async (apiUrl) => {
    const normalizedApiUrl = apiUrl.trim().replace(/\/$/, "");

    await AppStorage.setApiUrl(normalizedApiUrl);
    set({ apiUrl: normalizedApiUrl });
  },

  setOfflineAttendanceAvailable: (offlineAttendanceAvailable) =>
    set({ offlineAttendanceAvailable }),

  setOfflineAttendanceSyncing: (offlineAttendanceSyncing) =>
    set({ offlineAttendanceSyncing }),

  setServerTime: (serverTime) =>
    set({
      serverTime: new Date(serverTime).getTime(),
      serverTimeSyncedAt: performance.now(),
    }),

  setUpdateInfo: async (info) => {
    await AppStorage.setUpdateInfo(info);

    set({
      latestVersion: info.latestVersion,
      latestBuild: info.latestBuild,
      minimumVersion: info.minimumVersion,
      minimumBuild: info.minimumBuild,
      webUrl: info.webUrl,
      latestDownloadUrl: info.latestDownloadUrl,
      availableDownloadUrl: info.availableDownloadUrl,
      releaseNotes: info.releaseNotes,
    });
  },

  setOptionalUpdate: (optionalUpdate) => set({ optionalUpdate }),
  setRequiredUpdate: (requiredUpdate) => set({ requiredUpdate }),
  setManualUpdateDialog: (manualUpdateDialog) => set({ manualUpdateDialog }),

  clearUpdateInfo: () =>
    set({
      latestVersion: null,
      latestBuild: null,
      minimumVersion: null,
      minimumBuild: null,
      webUrl: null,
      latestDownloadUrl: null,
      availableDownloadUrl: null,
      releaseNotes: null,
    }),

  hydrate: async () => {
    const [storedApiUrl, updateInfo] = await Promise.all([
      AppStorage.getApiUrl(),
      AppStorage.getUpdateInfo(),
    ]);

    set({
      apiUrl: storedApiUrl ?? DEFAULT_API_URL,
      ...(updateInfo ?? {}),
    });
  },

  reset: async () => {
    await AppStorage.clear();

    set({
      ...INITIAL_STATE,
    });
  },
}));

// Application information
export const useAppVersion = () => useAppStore((s) => s.version);
export const useAppBuildNumber = () => useAppStore((s) => s.buildNumber);
export const useApiUrl = () => useAppStore((s) => s.apiUrl);

export const useOfflineAttendanceAvailable = () =>
  useAppStore((s) => s.offlineAttendanceAvailable);

export const useOfflineAttendanceSyncing = () =>
  useAppStore((s) => s.offlineAttendanceSyncing);

// Server time
export const useServerTime = () => useAppStore((s) => s.serverTime);

// Update information
export const useLatestVersion = () => useAppStore((s) => s.latestVersion);
export const useLatestBuild = () => useAppStore((s) => s.latestBuild);
export const useMinimumVersion = () => useAppStore((s) => s.minimumVersion);
export const useMinimumBuild = () => useAppStore((s) => s.minimumBuild);
export const useWebUrl = () => useAppStore((s) => s.webUrl);
export const useLatestDownloadUrl = () => useAppStore((s) => s.latestDownloadUrl);
export const useAvailableDownloadUrl = () => useAppStore((s) => s.availableDownloadUrl);
export const useReleaseNotes = () => useAppStore((s) => s.releaseNotes);
export const useOptionalUpdate = () => useAppStore((s) => s.optionalUpdate);
export const useRequiredUpdate = () => useAppStore((s) => s.requiredUpdate);
export const useManualUpdateDialog = () => useAppStore((s) => s.manualUpdateDialog);

// Actions
export const useSetApiUrl = () => useAppStore((s) => s.setApiUrl);

export const useSetOfflineAttendanceAvailable = () =>
  useAppStore((s) => s.setOfflineAttendanceAvailable);

export const useSetOfflineAttendanceSyncing = () =>
  useAppStore((s) => s.setOfflineAttendanceSyncing);

export const useServerTimeSyncedAt = () => useAppStore((s) => s.serverTimeSyncedAt);
export const useSetUpdateInfo = () => useAppStore((s) => s.setUpdateInfo);
export const useSetOptionalUpdate = () => useAppStore((s) => s.setOptionalUpdate);
export const useSetRequiredUpdate = () => useAppStore((s) => s.setRequiredUpdate);
export const useSetManualUpdateDialog = () => useAppStore((s) => s.setManualUpdateDialog);

export const useClearUpdateInfo = () => useAppStore((s) => s.clearUpdateInfo);
export const useResetApp = () => useAppStore((s) => s.reset);

import AsyncStorage from "@react-native-async-storage/async-storage";

const KEYS = {
  API_URL: "api_url",
  OFFLINE_ATTENDANCE_AVAILABLE: "offline_attendance_available",
  UPDATE_INFO: "update_info",
};

export const AppStorage = {
  getApiUrl: async () => AsyncStorage.getItem(KEYS.API_URL),

  setApiUrl: async (apiUrl: string) => AsyncStorage.setItem(KEYS.API_URL, apiUrl),

  getOfflineAttendanceAvailable: async () =>
    (await AsyncStorage.getItem(KEYS.OFFLINE_ATTENDANCE_AVAILABLE)) === "true",

  setOfflineAttendanceAvailable: async (available: boolean) =>
    AsyncStorage.setItem(KEYS.OFFLINE_ATTENDANCE_AVAILABLE, String(available)),

  getUpdateInfo: async () => {
    const value = await AsyncStorage.getItem(KEYS.UPDATE_INFO);
    return value ? JSON.parse(value) : null;
  },

  setUpdateInfo: async (info: unknown) =>
    AsyncStorage.setItem(KEYS.UPDATE_INFO, JSON.stringify(info)),

  clear: async () => AsyncStorage.multiRemove(Object.values(KEYS)),
};

import axios from "axios";
import Constants from "expo-constants";
import { Platform } from "react-native";

import { AuthStorage } from "@/storage/auth.storage";
import { useAppStore } from "@/store/app.store";

export const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use(async (config) => {
  const session = await AuthStorage.get();
  const apiUrl = useAppStore.getState().apiUrl;
  const apiKey = process.env.EXPO_PUBLIC_API_KEY;

  if (apiUrl) config.baseURL = apiUrl;
  if (apiKey) config.headers["X-API-Key"] = apiKey;

  config.headers["X-App-Version"] = Constants.expoConfig?.version ?? "unknown";

  config.headers["X-App-Build"] = String(
    Constants.expoConfig?.android?.versionCode ?? "unknown",
  );

  config.headers["X-Platform"] = Platform.OS;

  if (session?.accessToken && config.url !== "/auth/login") {
    config.headers.Authorization = `${session.tokenType} ${session.accessToken}`;
  }

  if (config.data instanceof FormData) {
    delete config.headers["Content-Type"];
    delete config.headers["content-type"];
    if (typeof config.headers.unset === "function") {
      config.headers.unset("Content-Type");
      config.headers.unset("content-type");
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => {
    const serverTime = response.headers["x-server-time"];

    if (serverTime) {
      useAppStore.getState().setServerTime(serverTime);
    }

    return response;
  },
  (error) => {
    if (
      axios.isAxiosError(error) &&
      error.response?.status === 426 &&
      error.response.data?.code === "APP_UPDATE_REQUIRED"
    ) {
      const data = error.response.data.data;

      const store = useAppStore.getState();

      void store.setUpdateInfo({
        latestVersion: data.latestVersion,
        latestBuild: data.latestBuild,
        minimumVersion: data.minimumVersion,
        minimumBuild: data.minimumBuild,
        webUrl: data.webUrl,
        latestDownloadUrl: data.latestDownloadUrl,
        availableDownloadUrl: data.availableDownloadUrl,
        releaseNotes: data.releaseNotes,
      });

      store.setOptionalUpdate(false);
      store.setRequiredUpdate(true);
    }

    if (__DEV__) {
      if (axios.isAxiosError(error)) {
        console.group();

        console.log("Status:", error.response?.status);
        console.log("Method:", error.config?.method?.toUpperCase());
        console.log("URL:", process.env.EXPO_PUBLIC_API_URL, error.config?.url);
        console.log("Headers:", error.config?.headers);
        console.log("Request:", error.config?.data);
        console.log("Response:", error.response?.data);

        console.groupEnd();
      } else {
        console.error(error);
      }
    }

    return Promise.reject(error);
  },
);

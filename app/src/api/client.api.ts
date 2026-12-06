import axios from "axios";
import { useAppStore } from "@/store/app.store";
import { useAuthStore } from "@/store/auth.store";

export const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL,
  headers: {
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const session = useAuthStore.getState().session;
  const apiUrl = useAppStore.getState().apiUrl;

  if (apiUrl) config.baseURL = apiUrl;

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

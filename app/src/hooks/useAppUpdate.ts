import { useRef, useState } from "react";
import { Platform } from "react-native";

import { File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";

import { getAppVersion } from "@/api/app.api";
import {
  useAppStore,
  useManualUpdateDialog,
  useOptionalUpdate,
  useRequiredUpdate,
  useSetManualUpdateDialog,
  useSetOptionalUpdate,
  useSetRequiredUpdate,
} from "@/store/app.store";
import { useShowSnackbar } from "@/store/snackbar.store";

type ApkFile = File & {
  exists: boolean;
  size: number;
  contentUri: string;
  delete: () => void;
};

const getApkFile = () => new File(Paths.cache, "app-update.apk") as ApkFile;

const deleteApk = () => {
  const file = getApkFile();

  if (file.exists) {
    file.delete();
  }
};

export function useAppUpdate() {
  const optionalUpdate = useOptionalUpdate();
  const requiredUpdate = useRequiredUpdate();
  const manualUpdateDialog = useManualUpdateDialog();

  const setOptionalUpdate = useSetOptionalUpdate();
  const setRequiredUpdate = useSetRequiredUpdate();
  const setManualUpdateDialog = useSetManualUpdateDialog();

  const showSnackbar = useShowSnackbar();

  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);

  const downloadController = useRef<AbortController | null>(null);

  const checkForUpdate = async () => {
    if (loading) return;

    try {
      setLoading(true);

      const data = await getAppVersion();

      if (!data) return;

      await useAppStore.getState().setUpdateInfo({
        latestVersion: data.latestVersion,
        latestBuild: data.latestBuild,
        minimumVersion: data.minimumVersion,
        minimumBuild: data.minimumBuild,
        webUrl: data.webUrl,
        latestDownloadUrl: data.latestDownloadUrl,
        availableDownloadUrl: data.availableDownloadUrl,
        releaseNotes: data.releaseNotes,
      });

      const { buildNumber } = useAppStore.getState();

      if (Platform.OS !== "android" || buildNumber === null) {
        return;
      }

      const hasDownloadUrl = !!(
        data.latestDownloadUrl?.trim() || data.availableDownloadUrl?.trim()
      );

      const isRequired = buildNumber < data.minimumBuild;
      const isAvailable = hasDownloadUrl && buildNumber < data.latestBuild;

      setRequiredUpdate(isRequired);
      setOptionalUpdate(!isRequired && isAvailable);
    } catch (error) {
      console.error("Failed to check app update:", error);
    } finally {
      setLoading(false);
    }
  };

  const openUpdateDialog = () => {
    setManualUpdateDialog(true);
  };

  const closeUpdateDialog = () => {
    setManualUpdateDialog(false);
  };

  const updateApp = async () => {
    if (downloading) return;

    const { latestDownloadUrl, availableDownloadUrl } = useAppStore.getState();

    const url = latestDownloadUrl?.trim() || availableDownloadUrl?.trim();

    if (!url) {
      showSnackbar("No APK download link is available.", "error");
      return;
    }

    if (Platform.OS !== "android") {
      showSnackbar("APK installation is only supported on Android.", "error");
      return;
    }

    if (!url.startsWith("https://")) {
      showSnackbar(
        "Invalid download link. Please use a secure HTTPS APK download URL.",
        "error",
      );
      return;
    }

    const controller = new AbortController();
    downloadController.current = controller;

    try {
      setDownloading(true);
      setDownloadProgress(0);

      // Remove any previous APK.
      deleteApk();

      const apkFile = getApkFile();

      // Download the APK. Rejects on HTTP errors and on abort.
      await File.downloadFileAsync(url, apkFile, {
        idempotent: true,
        signal: controller.signal,
        onProgress: ({ bytesWritten, totalBytes }) => {
          if (controller.signal.aborted || totalBytes <= 0) return;

          setDownloadProgress(Math.round((bytesWritten / totalBytes) * 100));
        },
      });

      if (controller.signal.aborted) return;

      // Verify downloaded file exists and is not empty.
      if (!apkFile.exists || !apkFile.size) {
        throw new Error("Downloaded APK is empty.");
      }

      setDownloadProgress(100);

      // Download is complete. Cancellation is no longer available
      // once the Android installer is launched.
      setDownloading(false);
      downloadController.current = null;

      await IntentLauncher.startActivityAsync("android.intent.action.INSTALL_PACKAGE", {
        data: apkFile.contentUri,
        type: "application/vnd.android.package-archive",
        flags: 1,
      });
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error("APK update failed:", error);

        showSnackbar(
          error instanceof Error
            ? error.message
            : "Unable to download or install the update.",
          "error",
        );
      }
    } finally {
      // Skip cleanup if a newer download has started.
      const isStale =
        downloadController.current !== null && downloadController.current !== controller;

      if (!isStale) {
        downloadController.current = null;
        setDownloading(false);

        if (controller.signal.aborted) {
          setDownloadProgress(0);

          try {
            deleteApk();
          } catch (error) {
            console.error("Failed to delete partial APK:", error);
          }
        }
      }
    }
  };

  const cancelDownload = () => {
    const controller = downloadController.current;

    if (!controller || controller.signal.aborted) return;

    controller.abort();

    setDownloadProgress(0);
    setDownloading(false);
  };

  const dismissOptionalUpdate = () => {
    setOptionalUpdate(false);
  };

  return {
    optionalUpdate,
    requiredUpdate,
    manualUpdateDialog,

    loading,
    downloading,
    downloadProgress,

    checkForUpdate,
    openUpdateDialog,
    closeUpdateDialog,
    updateApp,
    cancelDownload,
    dismissOptionalUpdate,
  };
}
import { useState } from "react";
import { Linking, Platform } from "react-native";

import { getAppVersion } from "@/api/app.api";
import { useAppStore } from "@/store/app.store";

export function useAppUpdate() {
  const optionalUpdate = useAppStore((s) => s.optionalUpdate);
  const requiredUpdate = useAppStore((s) => s.requiredUpdate);
  const manualUpdateDialog = useAppStore((s) => s.manualUpdateDialog);

  const setOptionalUpdate = useAppStore((s) => s.setOptionalUpdate);
  const setRequiredUpdate = useAppStore((s) => s.setRequiredUpdate);

  const setManualUpdateDialog = useAppStore((s) => s.setManualUpdateDialog);
  const [loading, setLoading] = useState(false);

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

      if (Platform.OS !== "android" || buildNumber === null) return;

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
    const { latestDownloadUrl, availableDownloadUrl } = useAppStore.getState();

    const url = latestDownloadUrl ?? availableDownloadUrl;

    if (!url) return;

    try {
      await Linking.openURL(url);
    } catch (error) {
      console.error("Failed to open app download:", error);
    }
  };

  const dismissOptionalUpdate = () => {
    setOptionalUpdate(false);
  };

  return {
    optionalUpdate,
    requiredUpdate,
    manualUpdateDialog,
    loading,
    checkForUpdate,
    openUpdateDialog,
    closeUpdateDialog,
    updateApp,
    dismissOptionalUpdate,
  };
}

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
    if (Platform.OS !== "android" || loading) return;

    try {
      setLoading(true);

      const data = await getAppVersion();

      await useAppStore.getState().setUpdateInfo({
        latestVersion: data.latest_version,
        latestBuild: data.latest_build,
        minimumVersion: data.minimum_version,
        minimumBuild: data.minimum_build,
        webUrl: data.web_url,
        downloadUrl: data.download_url,
        releaseNotes: data.release_notes,
      });

      const { buildNumber } = useAppStore.getState();

      if (buildNumber === null) return;

      const isRequired = buildNumber < data.minimum_build;
      const isAvailable = buildNumber < data.latest_build;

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

  const openWebUrl = async () => {
    const { webUrl } = useAppStore.getState();

    if (!webUrl) return;

    try {
      await Linking.openURL(webUrl);
    } catch (error) {
      console.error("Failed to open web URL:", error);
    }
  };

  const updateApp = async () => {
    const { downloadUrl } = useAppStore.getState();

    if (!downloadUrl) return;

    try {
      await Linking.openURL(downloadUrl);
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
    openWebUrl,
    updateApp,
    dismissOptionalUpdate,
  };
}

import { AppUpdateDialog } from "@/components/ui/AppUpdateDialog";
import { useAppUpdate } from "@/hooks/useAppUpdate";

export function AppDialogs() {
  const {
    manualUpdateDialog,
    downloading,
    downloadProgress,
    updateApp,
    cancelDownload,
    closeUpdateDialog,
  } = useAppUpdate();

  return (
    <AppUpdateDialog
      visible={manualUpdateDialog}
      downloading={downloading}
      downloadProgress={downloadProgress}
      onUpdate={updateApp}
      onCancel={cancelDownload}
      onDismiss={closeUpdateDialog}
    />
  );
}
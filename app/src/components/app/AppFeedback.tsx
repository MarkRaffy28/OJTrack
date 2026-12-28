import { Snackbar } from "@/components/ui/Snackbar";
import { useAppUpdate } from "@/hooks/useAppUpdate";

import {
  useSnackbarVisible,
  useSnackbarType,
  useSnackbarMessage,
  useSnackbarDuration,
  useSnackbarIcon,
  useHideSnackbar,
} from "@/store/snackbar.store";

export function AppFeedback() {
  const { optionalUpdate, dismissOptionalUpdate, openUpdateDialog } = useAppUpdate();

  const visible = useSnackbarVisible();
  const type = useSnackbarType();
  const message = useSnackbarMessage();
  const duration = useSnackbarDuration();
  const icon = useSnackbarIcon();
  const hideSnackbar = useHideSnackbar();

  return (
    <>
      <Snackbar
        visible={optionalUpdate}
        type="info"
        message="A new update is available."
        duration={10000}
        onDismiss={dismissOptionalUpdate}
        action={{
          label: "UPDATE",
          textColor: "#FFFFFF",
          onPress: () => {
            dismissOptionalUpdate();
            openUpdateDialog();
          },
        }}
      />

      <Snackbar
        visible={visible}
        type={type}
        message={message}
        duration={duration}
        icon={icon}
        onDismiss={hideSnackbar}
      />
    </>
  );
}

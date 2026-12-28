import { useEffect, useRef } from "react";

import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useShowSnackbar } from "@/store/snackbar.store";

export function useNetworkStatusFeedback() {
  const { isOnline } = useNetworkStatus();
  const showSnackbar = useShowSnackbar();

  const isInitialMountRef = useRef(true);
  const wasOfflineRef = useRef(false);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;

      return;
    }

    if (!isOnline) {
      if (!wasOfflineRef.current) {
        wasOfflineRef.current = true;

        showSnackbar("You are offline", "warning", "wifi-off");
      }

      return;
    }

    if (wasOfflineRef.current) {
      wasOfflineRef.current = false;

      showSnackbar("Connection restored", "success", "wifi");
    }
  }, [isOnline, showSnackbar]);
}

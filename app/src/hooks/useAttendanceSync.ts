import { useEffect, useRef, useState } from "react";
import { queryClient } from "@/api/queryClient";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { syncPendingAttendance } from "@/services/attendanceSync.service";
import { useShowSnackbar } from "@/store/snackbar.store";
import { pluralize } from "@/utils/string.utils";

export const useAttendanceSync = (studentId: number | null, isReady: boolean) => {
  const { isOnline } = useNetworkStatus();
  const showSnackbar = useShowSnackbar();

  const isSyncingRef = useRef(false);

  const [isSyncing, setIsSyncing] = useState(false);

  const [lastResult, setLastResult] = useState<{
    total: number;
    synced: number;
    failed: number;
    pending: number;
  } | null>(null);

  useEffect(() => {
    if (!isReady || !studentId || !isOnline || isSyncingRef.current) {
      return;
    }

    let isMounted = true;

    const sync = async () => {
      isSyncingRef.current = true;
      setIsSyncing(true);

      try {
        const result = await syncPendingAttendance(studentId);

        if (isMounted) {
          setLastResult(result);

          if (result.synced > 0) {
            await queryClient.invalidateQueries({
              queryKey: ["attendance"],
              refetchType: "active",
            });

            showSnackbar(
              `Synced ${result.synced} offline attendance ${pluralize(result.synced, "record")}.`,
            );
          }

          if (result.failed > 0) {
            showSnackbar(
              `${result.failed} offline attendance ${pluralize(result.failed, "record")} could not sync. Review and edit them before retrying.`,
              "error",
              8000,
            );
          }
        }
      } catch (error) {
        showSnackbar("Attendance synchronization failed", "error");

        console.error("Attendance synchronization failed:", error);
      } finally {
        isSyncingRef.current = false;

        if (isMounted) {
          setIsSyncing(false);
        }
      }
    };

    void sync();

    return () => {
      isMounted = false;
    };
  }, [studentId, isOnline, isReady, showSnackbar]);

  return {
    isOnline,
    isSyncing,
    lastResult,
  };
};

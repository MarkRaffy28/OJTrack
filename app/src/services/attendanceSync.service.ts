import { syncOfflineAttendance } from "@/api/attendance.api";
import { attendanceRepository } from "@/database/repositories/attendance.repository";
import { useAppStore } from "@/store/app.store";
import { classifyAttendanceSyncError } from "@/utils/attendanceSync.utils";

export const syncPendingAttendance = async (studentId: number) => {
  const pendingRecords = (await attendanceRepository.getPending(studentId)).filter(
    (record) => record.syncStatus === "pending",
  );

  const results = {
    total: pendingRecords.length,
    synced: 0,
    failed: 0,
    pending: 0,
  };

  if (pendingRecords.length === 0) {
    return results;
  }

  const { setOfflineAttendanceSyncing } = useAppStore.getState();

  setOfflineAttendanceSyncing(true);

  try {
    for (const attendance of pendingRecords) {
    try {
      const response = await syncOfflineAttendance({
        localId: attendance.localId,
        date: attendance.date,
        ojtId: attendance.ojtId,
        slots: {
          morningIn: attendance.morningIn,
          morningOut: attendance.morningOut,
          afternoonIn: attendance.afternoonIn,
          afternoonOut: attendance.afternoonOut,
        },
        deviceRecordedAt: attendance.updatedAt,
      });

      const markedSynced = await attendanceRepository.markSynced(
        attendance.localId,
        attendance.updatedAt,
        response.attendance,
      );

      if (markedSynced) {
        results.synced++;
      } else {
        results.pending++;
      }
    } catch (error) {
      const errorType = classifyAttendanceSyncError(error);

      if (errorType === "retry" || errorType === "auth") {
        results.pending++;
        continue;
      }

      await attendanceRepository.markFailed(
        attendance.localId,
        error instanceof Error ? error.message : "Attendance sync failed",
      );

      results.failed++;
    }
  }
  } finally {
    setOfflineAttendanceSyncing(false);
  }

  return results;
};

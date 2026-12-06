import { randomUUID } from "expo-crypto";
import { getDatabase } from "@/database";
import type {
  AttendanceRow,
  AttendanceSlot,
  AttendanceSyncStatus,
  LocalAttendance,
  ServerAttendance,
  SaveAttendanceSlotParams,
} from "@/types/database.types";

const mapAttendance = (row: AttendanceRow): LocalAttendance => ({
  ...row,
  morningInVerified: Boolean(row.morningInVerified),
  morningOutVerified: Boolean(row.morningOutVerified),
  afternoonInVerified: Boolean(row.afternoonInVerified),
  afternoonOutVerified: Boolean(row.afternoonOutVerified),
  overtimeApproved: Boolean(row.overtimeApproved),
});

export const attendanceRepository = {
  async getAll(studentId: number) {
    const db = await getDatabase();

    const rows = await db.getAllAsync<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE studentId = ?
       ORDER BY date DESC`,
      studentId,
    );

    return rows.map(mapAttendance);
  },

  async getByDate(studentId: number, date: string) {
    const db = await getDatabase();

    const row = await db.getFirstAsync<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE studentId = ? AND date = ?`,
      studentId,
      date,
    );

    return row ? mapAttendance(row) : null;
  },

  async getPending(studentId: number) {
    const db = await getDatabase();

    const rows = await db.getAllAsync<AttendanceRow>(
      `SELECT * FROM attendance
       WHERE studentId = ?
       AND syncStatus IN ('pending', 'failed')
       ORDER BY date DESC`,
      studentId,
    );

    return rows.map(mapAttendance);
  },

  async markFailed(localId: string, error: string) {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE attendance SET
      syncStatus = 'failed',
      syncError = ?,
      updatedAt = ?
    WHERE localId = ?
      AND syncStatus != 'synced'`,
      error,
      new Date().toISOString(),
      localId,
    );
  },
  async markSynced(
    localId: string,
    updatedAt: string,
    attendance: ServerAttendance,
  ) {
    const db = await getDatabase();
    const now = new Date().toISOString();

    const result = await db.runAsync(
      `UPDATE attendance SET
      serverId = ?,

      morningIn = ?,
      morningInVerified = ?,

      morningOut = ?,
      morningOutVerified = ?,

      afternoonIn = ?,
      afternoonInVerified = ?,

      afternoonOut = ?,
      afternoonOutVerified = ?,

      overtimeHours = ?,
      overtimeApproved = ?,

      syncStatus = 'synced',
      lastSyncedAt = ?,
      syncError = NULL,
      updatedAt = ?

    WHERE localId = ? AND updatedAt = ?`,
      attendance.id,

      attendance.morningIn,
      Number(attendance.morningInVerified),

      attendance.morningOut,
      Number(attendance.morningOutVerified),

      attendance.afternoonIn,
      Number(attendance.afternoonInVerified),

      attendance.afternoonOut,
      Number(attendance.afternoonOutVerified),

      attendance.overtimeHours,
      Number(attendance.overtimeApproved),

      now,
      now,
      localId,
      updatedAt,
    );

    return result.changes > 0;
  },

  async retryFailed(localId: string) {
    const db = await getDatabase();

    await db.runAsync(
      `UPDATE attendance SET
      syncStatus = 'pending',
      syncError = NULL,
      updatedAt = ?
    WHERE localId = ?
      AND syncStatus = 'failed'`,
      new Date().toISOString(),
      localId,
    );
  },

  async save(attendance: LocalAttendance) {
    const db = await getDatabase();

    await db.runAsync(
      `INSERT INTO attendance (
        localId, serverId, studentId, ojtId, date,
        morningIn, morningInVerified,
        morningOut, morningOutVerified,
        afternoonIn, afternoonInVerified,
        afternoonOut, afternoonOutVerified,
        overtimeHours, overtimeApproved,
        syncStatus, lastSyncedAt, syncError,
        createdAt, updatedAt
      ) VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?
      )
      ON CONFLICT(studentId, date) DO UPDATE SET
        morningIn = excluded.morningIn,
        morningOut = excluded.morningOut,
        afternoonIn = excluded.afternoonIn,
        afternoonOut = excluded.afternoonOut,
        syncStatus = excluded.syncStatus,
        syncError = excluded.syncError,
        updatedAt = excluded.updatedAt`,
      attendance.localId,
      attendance.serverId,
      attendance.studentId,
      attendance.ojtId,
      attendance.date,
      attendance.morningIn,
      Number(attendance.morningInVerified),
      attendance.morningOut,
      Number(attendance.morningOutVerified),
      attendance.afternoonIn,
      Number(attendance.afternoonInVerified),
      attendance.afternoonOut,
      Number(attendance.afternoonOutVerified),
      attendance.overtimeHours,
      Number(attendance.overtimeApproved),
      attendance.syncStatus,
      attendance.lastSyncedAt,
      attendance.syncError,
      attendance.createdAt,
      attendance.updatedAt,
    );
  },

  async saveFromServer(attendance: ServerAttendance, studentId: number, ojtId: number) {
    const db = await getDatabase();
    const now = new Date().toISOString();

    await db.withExclusiveTransactionAsync(async (txn) => {
      const existing = await txn.getFirstAsync<{
        localId: string;
        syncStatus: AttendanceSyncStatus;
      }>(
        `SELECT localId, syncStatus
       FROM attendance
       WHERE studentId = ? AND date = ?`,
        studentId,
        attendance.date,
      );

      // Never overwrite local changes waiting for synchronization.
      if (existing && existing.syncStatus !== "synced") {
        return;
      }

      await txn.runAsync(
        `INSERT INTO attendance (
        localId, serverId, studentId, ojtId, date,
        morningIn, morningInVerified,
        morningOut, morningOutVerified,
        afternoonIn, afternoonInVerified,
        afternoonOut, afternoonOutVerified,
        overtimeHours, overtimeApproved,
        syncStatus, lastSyncedAt, syncError,
        createdAt, updatedAt
      )
      VALUES (
        ?, ?, ?, ?, ?,
        ?, ?, ?, ?, ?, ?, ?, ?,
        ?, ?, 'synced', ?, NULL, ?, ?
      )
      ON CONFLICT(studentId, date) DO UPDATE SET
        serverId = excluded.serverId,
        ojtId = excluded.ojtId,

        morningIn = excluded.morningIn,
        morningInVerified = excluded.morningInVerified,

        morningOut = excluded.morningOut,
        morningOutVerified = excluded.morningOutVerified,

        afternoonIn = excluded.afternoonIn,
        afternoonInVerified = excluded.afternoonInVerified,

        afternoonOut = excluded.afternoonOut,
        afternoonOutVerified = excluded.afternoonOutVerified,

        overtimeHours = excluded.overtimeHours,
        overtimeApproved = excluded.overtimeApproved,

        syncStatus = 'synced',
        lastSyncedAt = excluded.lastSyncedAt,
        syncError = NULL,
        updatedAt = excluded.updatedAt`,
        existing?.localId ?? randomUUID(),
        attendance.id,
        studentId,
        ojtId,
        attendance.date,
        attendance.morningIn,
        Number(attendance.morningInVerified),
        attendance.morningOut,
        Number(attendance.morningOutVerified),
        attendance.afternoonIn,
        Number(attendance.afternoonInVerified),
        attendance.afternoonOut,
        Number(attendance.afternoonOutVerified),
        attendance.overtimeHours,
        Number(attendance.overtimeApproved),
        now,
        now,
        now,
      );
    });
  },

  async saveSlot({ studentId, ojtId, date, slot, time }: SaveAttendanceSlotParams) {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const allowedSlots: AttendanceSlot[] = [
      "morningIn",
      "morningOut",
      "afternoonIn",
      "afternoonOut",
    ];

    if (!allowedSlots.includes(slot)) {
      throw new Error("Invalid attendance slot.");
    }

    await db.withExclusiveTransactionAsync(async (txn) => {
      const existing = await txn.getFirstAsync<{
        localId: string;
        serverId: number | null;
        syncStatus: AttendanceSyncStatus;
      }>(
        `SELECT localId, serverId, syncStatus
       FROM attendance
       WHERE studentId = ? AND date = ?`,
        studentId,
        date,
      );

      // A correction to a synchronized record is a new sync operation. This
      // prevents the server's localId idempotency check from discarding it.
      const localId =
        existing?.syncStatus === "synced" && existing.serverId !== null
          ? randomUUID()
          : (existing?.localId ?? randomUUID());

      await txn.runAsync(
        `INSERT INTO attendance (
        localId, serverId, studentId, ojtId, date,
        ${slot}, syncStatus, syncError,
        createdAt, updatedAt
      )
      VALUES (?, NULL, ?, ?, ?, ?, 'pending', NULL, ?, ?)
      ON CONFLICT(studentId, date) DO UPDATE SET
        ${slot} = excluded.${slot},
        localId = excluded.localId,
        syncStatus = 'pending',
        syncError = NULL,
        updatedAt = excluded.updatedAt`,
        localId,
        studentId,
        ojtId,
        date,
        time,
        now,
        now,
      );
    });
  },
};

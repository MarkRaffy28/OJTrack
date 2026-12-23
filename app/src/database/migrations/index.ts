
import type { SQLiteDatabase } from "expo-sqlite";

export const runMigrations = async (db: SQLiteDatabase) => {
  const result = await db.getFirstAsync<{ user_version: number }>(
    "PRAGMA user_version"
  );

  const currentVersion = result?.user_version ?? 0;

  if (currentVersion >= 1) return;

  await db.withTransactionAsync(async () => {
    await db.execAsync(`
      CREATE TABLE offices (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        address TEXT,
        contactEmail TEXT,
        contactPhone TEXT,

        morningIn TEXT NOT NULL,
        morningOut TEXT NOT NULL,
        afternoonIn TEXT NOT NULL,
        afternoonOut TEXT NOT NULL,
        overtimeCutoff TEXT,
        overtimeMinutes INTEGER NOT NULL DEFAULT 15,

        allowSaturdayAttendance INTEGER NOT NULL DEFAULT 0,
        allowSundayAttendance INTEGER NOT NULL DEFAULT 0,

        syncedAt TEXT NOT NULL
      );

      CREATE TABLE attendance (
        localId TEXT PRIMARY KEY NOT NULL,
        serverId INTEGER UNIQUE,

        studentId INTEGER NOT NULL,
        ojtId INTEGER NOT NULL,
        date TEXT NOT NULL,

        morningIn TEXT,
        morningInVerified INTEGER NOT NULL DEFAULT 0,

        morningOut TEXT,
        morningOutVerified INTEGER NOT NULL DEFAULT 0,

        afternoonIn TEXT,
        afternoonInVerified INTEGER NOT NULL DEFAULT 0,

        afternoonOut TEXT,
        afternoonOutVerified INTEGER NOT NULL DEFAULT 0,

        overtimeHours REAL NOT NULL DEFAULT 0,
        overtimeApproved INTEGER NOT NULL DEFAULT 0,

        syncStatus TEXT NOT NULL DEFAULT 'synced'
          CHECK (syncStatus IN ('synced', 'pending', 'failed')),

        lastSyncedAt TEXT,
        syncError TEXT,

        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL,

        UNIQUE(studentId, date)
      );

      CREATE INDEX idx_attendance_syncStatus
        ON attendance(syncStatus);

      CREATE INDEX idx_attendance_date
        ON attendance(date);
    `);

    await db.execAsync("PRAGMA user_version = 1");
  });
};

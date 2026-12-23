export type DatabaseRecord = {
  id: string;
  created_at: string;
  updated_at: string;
};

export type AttendanceSyncStatus = "synced" | "pending" | "failed";

export type LocalAttendance = {
  localId: string;
  serverId: number | null;

  studentId: number;
  ojtId: number;
  date: string;

  morningIn: string | null;
  morningInVerified: boolean;

  morningOut: string | null;
  morningOutVerified: boolean;

  afternoonIn: string | null;
  afternoonInVerified: boolean;

  afternoonOut: string | null;
  afternoonOutVerified: boolean;

  overtimeHours: number;
  overtimeApproved: boolean;

  syncStatus: AttendanceSyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;

  createdAt: string;
  updatedAt: string;
};

export type AttendanceSlot =
  | "morningIn"
  | "morningOut"
  | "afternoonIn"
  | "afternoonOut";

export type AttendanceRow = Omit<
  LocalAttendance,
  | "morningInVerified"
  | "morningOutVerified"
  | "afternoonInVerified"
  | "afternoonOutVerified"
  | "overtimeApproved"
> & {
  morningInVerified: number;
  morningOutVerified: number;
  afternoonInVerified: number;
  afternoonOutVerified: number;
  overtimeApproved: number;
};


export type LocalOffice = {
  id: number;
  name: string;
  address: string | null;
  contactEmail: string | null;
  contactPhone: string | null;

  morningIn: string | null;
  morningOut: string | null;
  afternoonIn: string | null;
  afternoonOut: string | null;
  overtimeCutoff: string | null;
  overtimeMinutes: number;

  allowSaturdayAttendance: number;
  allowSundayAttendance: number;

  syncedAt: string;
};

export type SaveAttendanceSlotParams = {
  studentId: number;
  ojtId: number;
  date: string;
  slot: AttendanceSlot;
  time: string;
};

export type ServerAttendance = {
  id: number;
  date: string;

  morningIn: string | null;
  morningInVerified: boolean;

  morningOut: string | null;
  morningOutVerified: boolean;

  afternoonIn: string | null;
  afternoonInVerified: boolean;

  afternoonOut: string | null;
  afternoonOutVerified: boolean;

  totalHours: number;
  overtimeHours: number;
  overtimeApproved: boolean;
};

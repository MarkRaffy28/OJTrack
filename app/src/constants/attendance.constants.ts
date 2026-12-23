import {
  AttendanceStatusColors,
  AttendanceVerificationFlags,
  SessionFlags,
} from "@/types/attendance.types";
import { MaterialColorName } from "@/types/color.types";

export const DEFAULT_MORNING_IN_TIME = "08:00:00";
export const DEFAULT_MORNING_OUT_TIME = "12:00:00";
export const DEFAULT_AFTERNOON_IN_TIME = "13:00:00";
export const DEFAULT_AFTERNOON_OUT_TIME = "17:00:00";
export const DEFAULT_OVERTIME_CUTOFF_TIME = "17:30:00";

export const ATTENDANCE_FLAGS = {
  MORNING_IN: 1 << 0,
  MORNING_OUT: 1 << 1,
  AFTERNOON_IN: 1 << 2,
  AFTERNOON_OUT: 1 << 3,

  MORNING_IN_VERIFIED: 1 << 4,
  MORNING_OUT_VERIFIED: 1 << 5,
  AFTERNOON_IN_VERIFIED: 1 << 6,
  AFTERNOON_OUT_VERIFIED: 1 << 7,
} as const;

export const ATTENDANCE_VERIFICATION_FLAGS = {
  MORNING_IN: ATTENDANCE_FLAGS.MORNING_IN_VERIFIED,
  MORNING_OUT: ATTENDANCE_FLAGS.MORNING_OUT_VERIFIED,
  AFTERNOON_IN: ATTENDANCE_FLAGS.AFTERNOON_IN_VERIFIED,
  AFTERNOON_OUT: ATTENDANCE_FLAGS.AFTERNOON_OUT_VERIFIED,
} as const;

export const SESSION_FLAGS = {
  morningIn: "MORNING_IN",
  morningOut: "MORNING_OUT",
  afternoonIn: "AFTERNOON_IN",
  afternoonOut: "AFTERNOON_OUT",
} as const satisfies Record<string, AttendanceVerificationFlags>;

export const ATTENDANCE_SESSIONS = Object.keys(SESSION_FLAGS) as SessionFlags;

export const ATTENDANCE_STATUS_COLORS = {
  notStarted: "blueGrey",
  inProgress: "blue",
  incomplete: "orange",
  absent: "red",
  pending: "amber",
  verified: "green",
  rejected: "deepOrange",
  late: "orange",
  overtime: "teal",
} as const satisfies Record<string, MaterialColorName>;

export const ATTENDANCE_SESSION_STATUS = Object.keys(
  ATTENDANCE_STATUS_COLORS,
) as AttendanceStatusColors;

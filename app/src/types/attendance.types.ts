import {
  ATTENDANCE_SESSION_STATUS,
  ATTENDANCE_SESSIONS,
  ATTENDANCE_STATUS_COLORS,
  ATTENDANCE_VERIFICATION_FLAGS,
  SESSION_FLAGS,
} from "@/constants/attendance.constants";

export type AttendanceSession = (typeof ATTENDANCE_SESSIONS)[number];
export type AttendanceSessionStatus = (typeof ATTENDANCE_SESSION_STATUS)[number];

export type AttendanceStatusColors = (keyof typeof ATTENDANCE_STATUS_COLORS)[];
export type AttendanceVerificationFlags = keyof typeof ATTENDANCE_VERIFICATION_FLAGS;
export type SessionFlags = (keyof typeof SESSION_FLAGS)[];

import {
  AttendanceDisabledDatesResponseSchema,
  AttendanceHistoryItemResponseSchema,
  AttendanceHistoryResponseSchema,
  AttendanceDayResponseSchema,
  AttendanceSummaryRequest,
  AttendanceSummaryRequestSchema,
  AttendanceSummaryResponseSchema,
  ManualAttendanceRequest,
  ManualAttendanceRequestSchema,
  OfflineAttendanceSyncRequest,
  OfflineAttendanceSyncRequestSchema,
  OfflineAttendanceSyncResponseSchema,
  QRAttendanceRequest,
  QRAttendanceRequestSchema,
  QRAttendanceResponseSchema,
  QRCodeResponseSchema,
} from "@/schemas/attendance.schema";
import { get, patch, post } from "./request.api";

export const getDisabledAttendanceDates = async () =>
  get("/attendance/disabled-dates", AttendanceDisabledDatesResponseSchema);

export const getTodayAttendance = async () =>
  get("/attendance/today", AttendanceDayResponseSchema);

export const submitManualAttendance = async (data: ManualAttendanceRequest) =>
  post("/attendance/manual", data, ManualAttendanceRequestSchema);

export const updateManualAttendance = async (data: ManualAttendanceRequest) =>
  patch(
    `/attendance/${data.id}`,
    data,
    ManualAttendanceRequestSchema,
    AttendanceHistoryItemResponseSchema,
  );

export const submitQrAttendance = async (data: QRAttendanceRequest) =>
  post("/attendance/qr", data, QRAttendanceRequestSchema, QRAttendanceResponseSchema);

export const syncOfflineAttendance = async (data: OfflineAttendanceSyncRequest) => {
  return post(
    "/attendance/sync",
    data,
    OfflineAttendanceSyncRequestSchema,
    OfflineAttendanceSyncResponseSchema,
  );
};

export const getAttendanceSummary = async (params?: AttendanceSummaryRequest) =>
  get(
    "/attendance/summary",
    AttendanceSummaryResponseSchema,
    params,
    AttendanceSummaryRequestSchema,
  );

export const getAttendanceHistory = async () =>
  get("/attendance", AttendanceHistoryResponseSchema);

export const getTraineeAttendanceHistory = async (studentId?: number) =>
  get(
    studentId ? `/attendance?student_id=${studentId}` : "/attendance",
    AttendanceHistoryResponseSchema,
  );

export const getAttendance = async (id: number) =>
  get(`/attendance/${id}`, AttendanceHistoryItemResponseSchema);

export const approveAttendance = async (id: number, slot?: string) =>
  post(
    `/attendance/${id}/approve`,
    slot ? { slot } : {},
    undefined,
    AttendanceHistoryItemResponseSchema,
  );

export const getQrCode = async () =>
  get("/attendance/supervisor/qr", QRCodeResponseSchema);


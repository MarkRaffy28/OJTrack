import axios from "axios";
import NetInfo from "@react-native-community/netinfo";

import { api } from "@/api";
import { attendanceRepository } from "@/database/repositories/attendance.repository";

import {
  DEFAULT_AFTERNOON_OUT_TIME,
  DEFAULT_MORNING_IN_TIME,
} from "@/constants/attendance.constants";

import { officeRepository } from "@/database/repositories/office.repository";
import { ManualAttendanceRequest } from "@/schemas/attendance.schema";
import { AttendanceSlot } from "@/types/database.types";
import { parseDateOnly } from "@/utils/date.utils";

type SubmitAttendanceParams = {
  studentId: number;
  ojtId: number;
  date: string;
  slot: AttendanceSlot;
  time: string;
  overtimeCutoff?: string | null;
  payload: ManualAttendanceRequest & { id?: number };
};

export const submitAttendance = async ({
  studentId,
  ojtId,
  date,
  slot,
  time,
  overtimeCutoff,
  payload,
}: SubmitAttendanceParams) => {
  const networkState = await NetInfo.fetch();

  const isOnline =
    networkState.isConnected === true && networkState.isInternetReachable !== false;

  if (isOnline) {
    try {
      return await api.submitManualAttendance(payload);
    } catch (error) {
      // Connectivity may disappear after NetInfo reports online. Queue only
      // transport failures; preserve API validation and auth errors.
      if (!axios.isAxiosError(error) || error.response) {
        throw error;
      }
    }
  }

  let existing = await attendanceRepository.getByDate(studentId, date);

  // Seed the local record when the student goes offline after previously
  // loading today's server attendance but before any local sync was created.
  if (!existing && payload.id && payload.id > 0) {
    await attendanceRepository.saveFromServer(
      {
        id: payload.id,
        date,
        morningIn: payload.morningIn ?? null,
        morningInVerified: payload.morningInVerified ?? false,
        morningOut: payload.morningOut ?? null,
        morningOutVerified: payload.morningOutVerified ?? false,
        afternoonIn: payload.afternoonIn ?? null,
        afternoonInVerified: payload.afternoonInVerified ?? false,
        afternoonOut: payload.afternoonOut ?? null,
        afternoonOutVerified: payload.afternoonOutVerified ?? false,
        totalHours: 0,
        overtimeHours: 0,
        overtimeApproved: false,
      },
      studentId,
      ojtId,
    );
    existing = await attendanceRepository.getByDate(studentId, date);
  }

  const nextSlot = !existing?.morningIn
    ? "morningIn"
    : !existing.morningOut
      ? "morningOut"
      : !existing.afternoonIn
        ? "afternoonIn"
        : !existing.afternoonOut
          ? "afternoonOut"
          : null;

  if (nextSlot === null) {
    throw new Error("All attendance slots for this date have already been logged.");
  }

  if (slot !== nextSlot) {
    const isAfternoonStart = slot === "afternoonIn" && !existing?.afternoonIn;
    const isLateMorningCheckout =
      slot === "morningOut" && !!existing?.morningIn && !existing.morningOut;

    if (!isAfternoonStart && !isLateMorningCheckout) {
      throw new Error(`The next attendance slot is ${nextSlot}.`);
    }
  }

  const cachedOffice = await officeRepository.get();

  const normalizedTime = time.length === 5 ? `${time}:00` : time;
  const cutoff =
    overtimeCutoff ?? cachedOffice?.overtimeCutoff ?? DEFAULT_AFTERNOON_OUT_TIME;

  const normalizedCutoff = cutoff.length === 5 ? `${cutoff}:00` : cutoff;

  // Apply the cached office rules immediately while offline. The server
  // repeats these checks when the record is synchronized.
  const dayOfWeek = parseDateOnly(date).getUTCDay() ;

  if (
    (dayOfWeek === 6 && cachedOffice?.allowSaturdayAttendance === 0) ||
    (dayOfWeek === 0 && cachedOffice?.allowSundayAttendance === 0)
  ) {
    throw new Error("Attendance is not allowed on this date.");
  }

  const earliestMorningIn = cachedOffice?.morningIn ?? DEFAULT_MORNING_IN_TIME;
  const afternoonStart = cachedOffice?.afternoonIn ?? "12:00:00";

  if (normalizedTime > normalizedCutoff) {
    throw new Error(
      `Attendance logging is only allowed until ${normalizedCutoff.slice(0, 5)}.`,
    );
  }

  if (slot === "morningIn" && normalizedTime < earliestMorningIn) {
    throw new Error(
      `Morning check-in is available from ${earliestMorningIn.slice(0, 5)}.`,
    );
  }

  if (slot === "afternoonIn" && normalizedTime < afternoonStart) {
    throw new Error(
      `Afternoon check-in is available from ${afternoonStart.slice(0, 5)}.`,
    );
  }

  if (slot === "morningOut" && normalizedTime >= afternoonStart) {
    throw new Error(
      `Morning checkout must be logged before ${afternoonStart.slice(0, 5)}.`,
    );
  }

  await attendanceRepository.saveSlot({
    studentId,
    ojtId,
    date,
    slot,
    time,
  });

  return attendanceRepository.getByDate(studentId, date);
};

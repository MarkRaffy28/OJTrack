import NetInfo from "@react-native-community/netinfo";

import { api } from "@/api";
import { attendanceRepository } from "@/database/repositories/attendance.repository";
import { ManualAttendanceRequest } from "@/schemas/attendance.schema";
import { AttendanceSlot } from "@/types/database.types";

type SubmitAttendanceParams = {
  studentId: number;
  ojtId: number;
  date: string;
  slot: AttendanceSlot;
  time: string;
  overtimeCutoff?: string | null;
  payload: ManualAttendanceRequest;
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
    return api.submitManualAttendance(payload);
  }

  let existing = await attendanceRepository.getByDate(studentId, date);

  // Seed the local record when the student goes offline after previously
  // loading today's server attendance but before any local sync was created.
  if (!existing && payload.id > 0) {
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

  const normalizedTime = time.length === 5 ? `${time}:00` : time;
  const cutoff = overtimeCutoff ?? "17:30:00";
  const normalizedCutoff = cutoff.length === 5 ? `${cutoff}:00` : cutoff;

  if (normalizedTime > normalizedCutoff) {
    throw new Error(
      `Attendance logging is only allowed until ${normalizedCutoff.slice(0, 5)}.`,
    );
  }

  if (slot === "afternoonIn" && normalizedTime < "12:00:00") {
    throw new Error("Afternoon check-in is available from 12:00 PM.");
  }

  if (slot === "morningOut" && normalizedTime >= "13:00:00") {
    throw new Error("Morning checkout must be logged before 1:00 PM.");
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

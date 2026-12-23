import { CalendarDayData } from "@/components/ui/Calendar";
import {
  ATTENDANCE_SESSIONS,
  ATTENDANCE_FLAGS,
  ATTENDANCE_VERIFICATION_FLAGS,
  DEFAULT_AFTERNOON_IN_TIME,
  DEFAULT_AFTERNOON_OUT_TIME,
  DEFAULT_MORNING_IN_TIME,
  DEFAULT_OVERTIME_CUTOFF_TIME,
  SESSION_FLAGS,
} from "@/constants/attendance.constants";
import {
  Attendance,
  AttendanceDayResponse,
  AttendanceHistoryResponse,
} from "@/schemas/attendance.schema";
import { Office } from "@/schemas/office.schema";
import { AttendanceSession, AttendanceSessionStatus } from "@/types/attendance.types";
import { formatDateOnly, parseDateOnly } from "@/utils/date.utils";
import { getTimeParts, toSeconds } from "@/utils/time.utils";

type CalendarMonthData = {
  month: Date;
  days: CalendarDayData[];
};

const DEFAULTS = {
  morningIn: DEFAULT_MORNING_IN_TIME,
  afternoonIn: DEFAULT_AFTERNOON_IN_TIME,
  afternoonOut: DEFAULT_AFTERNOON_OUT_TIME,
  overtimeCutoff: DEFAULT_OVERTIME_CUTOFF_TIME,
} as const;

export function getAttendanceStatus(
  attendance: Attendance | null,
  office: Office | null,
  session: AttendanceSession,
  date?: string,
): AttendanceSessionStatus {
  const period = session.startsWith("morning") ? "morning" : "afternoon";
  const isTimeIn = session.endsWith("In");
  const slot = `${period}${isTimeIn ? "In" : "Out"}` as const;

  const timeIn = attendance?.[`${period}In` as const];
  const timeOut = attendance?.[`${period}Out` as const];

  const { hour, minute, second } = getTimeParts();

  const now = hour * 3600 + minute * 60 + second;
  const cutoff = toSeconds(office?.overtimeCutoff ?? DEFAULTS.overtimeCutoff);
  const targetDate = attendance?.date ?? date;
  const isPastDay = !!targetDate && targetDate < formatDateOnly();
  const isOpen = !isPastDay && now <= cutoff;

  if (!timeIn) return isOpen ? "notStarted" : "absent";
  if (!isTimeIn && !timeOut) return isOpen ? "inProgress" : "incomplete";
  if (!attendance?.[`${slot}Verified` as const]) return "pending";

  if (isTimeIn) {
    const key = `${period}In` as const;
    const scheduled = toSeconds(office?.[key] ?? DEFAULTS[key]);
    const grace = (office?.overtimeMinutes ?? 0) * 60;

    return toSeconds(timeIn) > scheduled + grace ? "late" : "verified";
  }

  if (slot === "afternoonOut" && timeOut) {
    const end = toSeconds(office?.afternoonOut ?? DEFAULTS.afternoonOut);

    if (toSeconds(timeOut) > end) return "overtime";
  }

  return "verified";
}

export function mapAttendance(attendance: AttendanceDayResponse | null): Attendance {
  if (!attendance) return null;

  return {
    id: attendance.id,
    date: attendance.date,

    ...Object.fromEntries(
      ATTENDANCE_SESSIONS.flatMap((session, index) => {
        const flag = SESSION_FLAGS[session];

        return [
          [
            session,
            (attendance.flags & ATTENDANCE_FLAGS[flag]) !== 0
              ? attendance.logs[index]
              : null,
          ],
          [
            `${session}Verified`,
            (attendance.flags & ATTENDANCE_VERIFICATION_FLAGS[flag]) !== 0,
          ],
        ];
      }),
    ),

    totalHours: attendance.totalHours,
    overtimeHours: attendance.overtimeHours,
    overtimeApproved: attendance.overtimeApproved,
  };
}

export function mapAttendanceMonths(
  history: AttendanceHistoryResponse,
  office: Office | null = null,
): CalendarMonthData[] {
  const todayKey = formatDateOnly();

  return history.map(({ month, days }) => {
    const monthDate = parseDateOnly(`${month}-01`);
    const [year, monthNum] = month.split("-").map(Number);
    const daysInMonth = new Date(Date.UTC(year, monthNum, 0)).getUTCDate();

    const dayMap = new Map(
      days
        .filter(
          (attendance): attendance is NonNullable<AttendanceDayResponse> =>
            attendance !== null,
        )
        .map((attendance) => [attendance.date, attendance]),
    );

    const mappedDays: CalendarMonthData["days"] = [];

    for (let day = 1; day <= daysInMonth; day++) {
      const dateKey = `${month}-${String(day).padStart(2, "0")}`;
      const attendance = dayMap.get(dateKey);

      if (attendance) {
        const mapped = mapAttendance(attendance);
        const indicators = ATTENDANCE_SESSIONS.map((session) =>
          getAttendanceStatus(mapped, office, session),
        );

        mappedDays.push({
          ...mapped!,
          indicators,
        });
      } else if (dateKey <= todayKey) {
        const indicators = ATTENDANCE_SESSIONS.map((session) =>
          getAttendanceStatus(null, office, session, dateKey),
        );

        mappedDays.push({
          id: 0,
          date: dateKey,
          totalHours: 0,
          overtimeHours: 0,
          overtimeApproved: false,
          morningIn: null,
          morningInVerified: false,
          morningOut: null,
          morningOutVerified: false,
          afternoonIn: null,
          afternoonInVerified: false,
          afternoonOut: null,
          afternoonOutVerified: false,
          indicators,
        });
      }
    }

    return {
      month: monthDate,
      days: mappedDays,
    };
  });
}

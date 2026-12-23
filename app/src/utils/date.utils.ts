import { DATE_CONFIG } from "@/constants/date.constants";
import { USER_AGE } from "@/constants/user.constants";

const { TIME_ZONE, LOCALE } = DATE_CONFIG;

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Resolves a Date, date-only string (YYYY-MM-DD), or ISO timestamp string
 * into a Date and passes it to the callback.
 */
export const withResolvedDate = <T>(date: Date | string, callback: (resolved: Date) => T): T => {
  let resolved: Date;

  if (typeof date === "string") {
    const trimmed = date.trim();
    resolved = DATE_ONLY_REGEX.test(trimmed) ? parseDateOnly(trimmed) : new Date(trimmed);
  } else {
    resolved = date;
  }

  if (Number.isNaN(resolved.getTime())) {
    throw new Error(`Invalid date value: "${String(date)}"`);
  }

  return callback(resolved);
};

/**
 * Returns date parts in the configured timezone.
 *
 * Format: { year: 2026, month: 12, day: 15 }
 */
export const getDateParts = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => {
    const parts = new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(resolved);

    const getPart = (type: string) =>
      Number(parts.find((part) => part.type === type)?.value ?? 0);

    return {
      year: getPart("year"),
      month: getPart("month"),
      day: getPart("day"),
    };
  });


/**
 * Checks whether two dates represent the same calendar date
 * in the configured timezone.
 */
const isSameDate = (a: Date, b: Date) => {
  const first = getDateParts(a);
  const second = getDateParts(b);

  return (
    first.year === second.year && first.month === second.month && first.day === second.day
  );
};

/**
 * Returns today's date in the configured timezone.
 */
const getToday = () => {
  const { year, month, day } = getDateParts();

  return createDate(year, month, day);
};

/**
 * Creates a Date representing a calendar date in the configured timezone.
 */
export const createDate = (year?: number, month?: number, day?: number) => {
  const now = getDateParts();

  return new Date(Date.UTC(year ?? now.year, (month ?? now.month) - 1, day ?? now.day));
};

/**
 * Parses a date-only string or converts a Date into a date-only value.
 *
 * Format: YYYY-MM-DD
 */
export const parseDateOnly = (date: string | Date): Date => {
  if (typeof date === "string") {
    const [year, month, day] = date.split("-").map(Number);

    return createDate(year, month, day);
  }

  const { year, month, day } = getDateParts(date);

  return createDate(year, month, day);
};

/**
 * Returns the academic year options.
 *
 * Format: ["2025-2026", "2026-2027", "2027-2028"]
 */
export const getAcademicYearOptions = (startYear = 2023) => {
  const currentYear = getDateParts().year;

  return Array.from({ length: currentYear - startYear + 1 }, (_, index) => {
    const year = startYear + index;

    return {
      label: `${year}-${year + 1}`,
      value: `${year}-${year + 1}`,
    };
  });
};

/**
 * Returns the minimum and maximum birth date range based on the user's age.
 */
export const getBirthDateRange = () => {
  const { year, month, day } = getDateParts();

  return {
    startDate: createDate(year - USER_AGE.MAX, month, day),
    endDate: createDate(year - USER_AGE.MIN, month, day),
  };
};

/**
 * Returns all dates required to render a calendar month,
 * including leading and trailing dates from adjacent months.
 *
 * Month is zero-based (0 = January).
 * Each Date represents the corresponding calendar date
 * in the configured timezone.
 */
export const getCalendarDates = (year: number, month: number) => {
  const firstDay = getFirstDayOfMonth(year, month);
  const daysInMonth = getDaysInMonth(year, month);

  const totalDays = Math.ceil((firstDay + daysInMonth) / 7) * 7;

  return Array.from({ length: totalDays }, (_, index) =>
    createDate(year, month + 1, index - firstDay + 1),
  );
};

/**
 * Returns the total number of days in a month.
 *
 * Month is zero-based (0 = January).
 */
export const getDaysInMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

/**
 * Returns the weekday index (0 = Sunday, 6 = Saturday).
 *
 * Month is zero-based (0 = January).
 */
export const getFirstDayOfMonth = (year: number, month: number) =>
  new Date(Date.UTC(year, month, 1)).getUTCDay();

/**
 * Returns a date range for the past 50 years including today.
 */
export const getPastDateRange = () => {
  const { year, month, day } = getDateParts();

  return {
    startDate: createDate(year - 50, month, day),
    endDate: createDate(year, month, day),
  };
};

/**
 * Checks whether a date falls on Saturday.
 */
export const isSaturday = (date: Date | string) =>
  withResolvedDate(date, (resolved) => resolved.getUTCDay() === 6);

/**
 * Checks whether a date falls on Sunday.
 */
export const isSunday = (date: Date | string) =>
  withResolvedDate(date, (resolved) => resolved.getUTCDay() === 0);

/**
 * Returns the day of the month.
 */
export const formatDay = (date: Date | string) =>
  withResolvedDate(date, (resolved) =>
    new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      day: "2-digit",
    }).format(resolved),
  );

/**
 * Returns January 1, 1970
 */
export const formatDate = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) =>
    new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(resolved),
  );

/**
 * Returns Jan. 1, 1970
 */
export const formatShortDate = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => {
    const parts = new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      month: "short",
      day: "numeric",
      year: "numeric",
    }).formatToParts(resolved);

    const getPart = (type: string) =>
      parts.find((part) => part.type === type)?.value ?? "";

    const month = getPart("month");
    const day = getPart("day");
    const year = getPart("year");

    const formattedMonth = month === "May" ? month : `${month}.`;

    return `${formattedMonth} ${day}, ${year}`;
  });

/**
 * Returns YYYY-MM-DD
 */
export const formatDateOnly = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => {
    const { year, month, day } = getDateParts(resolved);

    return [year, String(month).padStart(2, "0"), String(day).padStart(2, "0")].join("-");
  });

/**
 * Returns Saturday, January 1 - 12:00:00 AM
 */
export const formatDateTime = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => {
    const datePart = new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      weekday: "long",
      month: "long",
      day: "numeric",
    }).format(resolved);

    const timePart = new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      hour: "numeric",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
    }).format(resolved);

    return `${datePart} - ${timePart}`;
  });

/**
 * Returns January 1970
 */
export const formatMonth = (date: Date | string) =>
  withResolvedDate(date, (resolved) =>
    new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      month: "long",
      year: "numeric",
    }).format(resolved),
  );

/**
 * Returns Today, Yesterday, or Saturday, January 1, 1970.
 */
export const formatRelativeDate = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => {
    const target = parseDateOnly(resolved);
    const today = getToday();

    if (isSameDate(target, today)) return "Today";

    const { year, month, day } = getDateParts(today);
    const yesterday = createDate(year, month, day - 1);

    if (isSameDate(target, yesterday)) return "Yesterday";

    return new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    }).format(target);
  });

import { DATE_CONFIG } from "@/constants/date.constants";
import {
  formatDate,
  getDateParts,
  parseDateOnly,
  withResolvedDate,
} from "@/utils/date.utils";

const { TIME_ZONE, LOCALE } = DATE_CONFIG;

/**
 * Returns the hour, minute, and second in the configured timezone.
 *
 * Format: { hour: 4, minute: 29, second: 0 }
 */
export const getTimeParts = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => {
    const parts = new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(resolved);

    const getPart = (type: string) =>
      Number(parts.find((part) => part.type === type)?.value ?? 0);

    return {
      hour: getPart("hour"),
      minute: getPart("minute"),
      second: getPart("second"),
    };
  });

/**
 * Returns the current hour (0–23) in the configured timezone.
 */
export const getCurrentHour = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) => getTimeParts(resolved).hour);

/**
 * Converts a 24-hour time string (HH:mm or HH:mm:ss) into total seconds since midnight.
 *
 * Example: "01:30:00" -> 5400
 */
export const toSeconds = (time: string) => {
  const [hours, minutes, seconds = 0] = time.split(":").map(Number);

  return hours * 3600 + minutes * 60 + seconds;
};

/**
 * Returns the time in 24-hour HH:mm:ss format.
 *
 * Example: "14:30:00"
 */
export const formatTimeOnly = (date: Date | string = new Date()) =>
  withResolvedDate(date, (resolved) =>
    new Intl.DateTimeFormat(LOCALE, {
      timeZone: TIME_ZONE,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).format(resolved),
  );

/**
 * Formats hours and minutes into an HH:mm string.
 *
 * Example: (9, 5) -> "09:05"
 */
export const formatHoursMinutes = (hours: number, minutes: number): string => {
  const h = String(hours).padStart(2, "0");
  const m = String(minutes).padStart(2, "0");

  return `${h}:${m}`;
};

/**
 * Formats an HH:mm time string into a human-readable format (e.g., "2:30 PM").
 * Returns an empty string if the value is invalid or undefined.
 */
export const formatNamedTime = (value: unknown): string => {
  if (typeof value !== "string" || !value) {
    return "";
  }

  const parts = value.split(":");
  const hours = parseInt(parts[0], 10);
  const minutes = parseInt(parts[1], 10);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return "";
  }

  const h = hours % 12 || 12;
  const period = hours < 12 ? "AM" : "PM";
  const m = String(minutes).padStart(2, "0");

  return `${h}:${m} ${period}`;
};

/**
 * Returns January 1, 1970, 2:30 PM
 */
export const formatDateNamedTime = (date: Date | string = new Date()) =>
  `${formatDate(date)}, ${formatNamedTime(formatTimeOnly(date))}`;

/**
 * Combines a calendar date and a wall-clock time in the configured
 * timezone into an ISO string.
 */
export const toISODateTime = (date: Date, hours: number, minutes: number) => {
  const wallClock = parseDateOnly(date).getTime() + (hours * 60 + minutes) * 60_000;

  const { year, month, day } = getDateParts(new Date(wallClock));
  const { hour, minute } = getTimeParts(new Date(wallClock));
  const offset = Date.UTC(year, month - 1, day, hour, minute) - wallClock;

  return new Date(wallClock - offset).toISOString();
};

/**
 * Returns countdown in "Xm Ys" format.
 *
 * Example: 125 -> "2m 5s"
 */
export const formatCountdown = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  return `${minutes}m ${remainingSeconds}s`;
};

/**
 * Returns a greeting based on the time of day.
 */
export const getGreeting = () => {
  const hour = getCurrentHour();

  if (hour >= 5 && hour < 12) return "Good Morning";
  if (hour >= 12 && hour < 18) return "Good Afternoon";
  if (hour >= 18 && hour < 22) return "Good Evening";
  return "Good Night";
};

import z from "zod";

const parseTimeToSeconds = (value: unknown): number | null => {
  if (typeof value !== "string" || !value) return null;

  const match = value.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);

  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3] ?? 0);

  return hours * 3600 + minutes * 60 + seconds;
};

const isAfter = (later: unknown, earlier: unknown): boolean => {
  const laterSec = parseTimeToSeconds(later);
  const earlierSec = parseTimeToSeconds(earlier);

  if (laterSec === null || earlierSec === null) return true;

  return laterSec > earlierSec;
};

const isAtOrBefore = (value: unknown, cutoff: string): boolean => {
  const valueSec = parseTimeToSeconds(value);
  const cutoffSec = parseTimeToSeconds(cutoff);

  if (valueSec === null || cutoffSec === null) return true;

  return valueSec <= cutoffSec;
};

export const manualAttendanceValidator = <T extends z.ZodObject<any>>(
  schema: T,
  overtimeCutoff?: string | null,
) => {
  const cutoff = overtimeCutoff ?? "17:30:00";

  return schema
    .refine((data) => isAfter(data.morningOut, data.morningIn), {
      path: ["morningOut"],
      error: "Morning Out must be after Morning In.",
    })
    .refine(
      (data) =>
        isAfter(data.afternoonIn, data.morningOut) &&
        isAfter(data.afternoonIn, data.morningIn),
      {
        path: ["afternoonIn"],
        error: "Afternoon In must be after Morning Out.",
      },
    )
    .refine(
      (data) =>
        isAfter(data.afternoonOut, data.afternoonIn) &&
        isAfter(data.afternoonOut, data.morningOut) &&
        isAfter(data.afternoonOut, data.morningIn),
      {
        path: ["afternoonOut"],
        error: "Afternoon Out must be after Afternoon In.",
      },
    )
    .refine((data) => isAtOrBefore(data.morningIn, cutoff), {
      path: ["morningIn"],
      error: `Attendance time must not be after ${cutoff.slice(0, 5)}.`,
    })
    .refine((data) => isAtOrBefore(data.morningOut, cutoff), {
      path: ["morningOut"],
      error: `Attendance time must not be after ${cutoff.slice(0, 5)}.`,
    })
    .refine((data) => isAtOrBefore(data.afternoonIn, cutoff), {
      path: ["afternoonIn"],
      error: `Attendance time must not be after ${cutoff.slice(0, 5)}.`,
    })
    .refine((data) => isAtOrBefore(data.afternoonOut, cutoff), {
      path: ["afternoonOut"],
      error: `Attendance time must not be after ${cutoff.slice(0, 5)}.`,
    });
};

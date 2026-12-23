import { z } from "zod";

const AttendanceTimesSchema = z.object({
  morningIn: z.string().nullable(),
  morningInVerified: z.boolean(),

  morningOut: z.string().nullable(),
  morningOutVerified: z.boolean(),

  afternoonIn: z.string().nullable(),
  afternoonInVerified: z.boolean(),

  afternoonOut: z.string().nullable(),
  afternoonOutVerified: z.boolean(),
});

export const AttendanceBaseSchema = z
  .object({
    id: z.number(),
    date: z.iso.date(),
    totalHours: z.number().default(0),
    overtimeHours: z.number().default(0),
    overtimeApproved: z.boolean().default(false),
  })
  .extend(AttendanceTimesSchema.shape);

export const AttendanceSummaryRangeSchema = z.enum([
  "all",
  "month",
  "week",
  "date_range",
]);

// Request Schemas
export const AttendanceRequestSchema = AttendanceTimesSchema;

export const ManualAttendanceRequestSchema = AttendanceRequestSchema.partial().extend({
  id: z.number().optional(),
  slot: z.enum(["morningIn", "morningOut", "afternoonIn", "afternoonOut"]).optional(),
});

export const QRAttendanceRequestSchema = z.object({
  qrPayload: z.string(),
});

export const OfflineAttendanceSyncRequestSchema = z.object({
  localId: z.uuid(),
  date: z.iso.date(),
  ojtId: z.number(),

  slots: z.object({
    morningIn: z.string().nullable(),
    morningOut: z.string().nullable(),
    afternoonIn: z.string().nullable(),
    afternoonOut: z.string().nullable(),
  }),

  deviceRecordedAt: z.iso.datetime(),
});

export const AttendanceSummaryRequestSchema = z.object({
  range: AttendanceSummaryRangeSchema.default("all"),
  start_date: z.iso.date().optional(),
  end_date: z.iso.date().optional(),
  student_id: z.number().int().positive().optional(),
});

// Response Schemas
export const AttendanceResponseSchema = AttendanceBaseSchema.nullable();

export const AttendanceDayResponseSchema = z
  .object({
    id: z.number(),
    date: z.iso.date(),
    flags: z.number().int().nonnegative(),
    logs: z.tuple([
      z.string().nullable(),
      z.string().nullable(),
      z.string().nullable(),
      z.string().nullable(),
    ]),
    totalHours: z.number().default(0),
    overtimeHours: z.number().default(0),
    overtimeApproved: z.boolean().default(false),
  })
  .nullable();

export const AttendanceSummaryResponseSchema = z.object({
  renderedHours: z.number(),
  presentDays: z.number().int().nonnegative(),
  absentDays: z.number().int().nonnegative(),
  lateDays: z.number().int().nonnegative(),
});

export const AttendanceHistoryItemResponseSchema = AttendanceBaseSchema;

export const AttendanceHistoryResponseSchema = z.array(
  z.object({
    month: z
      .string()
      .regex(/^\d{4}-\d{2}/)
      .transform((date) => date.slice(0, 7)),

    days: z.array(AttendanceDayResponseSchema),
  }),
);

export const AttendanceDisabledDatesResponseSchema = z.array(z.iso.date());

export const QRAttendanceResponseSchema = AttendanceBaseSchema.extend({
  message: z.string().optional(),
});

export const QRCodeResponseSchema = z.object({
  token: z.string(),
  officeName: z.string(),
});

export const OfflineAttendanceSyncResponseSchema = z.object({
  localId: z.uuid(),
  status: z.enum(["synced", "already_synced"]),
  attendance: AttendanceHistoryItemResponseSchema,
});

// Base
export type AttendanceBase = z.infer<typeof AttendanceBaseSchema>;
export type AttendanceSummaryRange = z.infer<typeof AttendanceSummaryRangeSchema>;

// Requests
export type AttendanceRequest = z.infer<typeof AttendanceRequestSchema>;
export type ManualAttendanceRequest = z.infer<typeof ManualAttendanceRequestSchema>;
export type QRAttendanceRequest = z.infer<typeof QRAttendanceRequestSchema>;

export type OfflineAttendanceSyncRequest = z.infer<
  typeof OfflineAttendanceSyncRequestSchema
>;

export type AttendanceSummaryRequest = z.input<typeof AttendanceSummaryRequestSchema>;

// Responses
export type Attendance = z.infer<typeof AttendanceResponseSchema>;
export type AttendanceDayResponse = z.infer<typeof AttendanceDayResponseSchema>;

export type AttendanceHistoryItemResponse = z.infer<
  typeof AttendanceHistoryItemResponseSchema
>;

export type AttendanceSummaryResponse = z.infer<typeof AttendanceSummaryResponseSchema>;
export type AttendanceHistoryResponse = z.infer<typeof AttendanceHistoryResponseSchema>;

export type AttendanceDisabledDatesResponse = z.infer<
  typeof AttendanceDisabledDatesResponseSchema
>;

export type QRAttendanceResponse = z.infer<typeof QRAttendanceResponseSchema>;
export type QRCodeResponse = z.infer<typeof QRCodeResponseSchema>;

export type OfflineAttendanceSyncResponse = z.infer<
  typeof OfflineAttendanceSyncResponseSchema
>;

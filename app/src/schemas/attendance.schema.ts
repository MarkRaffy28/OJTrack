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

export const AttendanceSchema = z
  .object({
    id: z.number(),
    date: z.iso.date(),
    totalHours: z.number().default(0),
    overtimeHours: z.number().default(0),
    overtimeApproved: z.boolean().default(false),
  })
  .extend(AttendanceTimesSchema.shape);

export const AttendanceHistoryItemSchema = AttendanceSchema.extend({
  totalHours: z.number().default(0),
});

export const AttendanceHistorySchema = z.array(AttendanceHistoryItemSchema);

export const AttendanceHistoryResponseSchema = AttendanceHistorySchema;
export const AttendanceHistoryItemResponseSchema = AttendanceHistoryItemSchema;

export const ManualAttendanceRequestSchema = AttendanceSchema.omit({
  date: true,
  totalHours: true,
  overtimeHours: true,
  overtimeApproved: true,
})
  .partial({
    morningIn: true,
    morningInVerified: true,
    morningOut: true,
    morningOutVerified: true,
    afternoonIn: true,
    afternoonInVerified: true,
    afternoonOut: true,
    afternoonOutVerified: true,
  })
  .extend({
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

export type OfflineAttendanceSyncRequest = z.infer<
  typeof OfflineAttendanceSyncRequestSchema
>;


export const QRCodeResponseSchema = z.object({
  token: z.string(),
  officeName: z.string(),
});

export const OfflineAttendanceSyncResponseSchema = z.object({
  localId: z.uuid(),
  status: z.enum(["synced", "already_synced"]),
  attendance: AttendanceHistoryItemSchema,
});

export const AttendanceResponseSchema = AttendanceSchema.nullable();
export const QRAttendanceResponseSchema = AttendanceHistoryItemSchema.extend({
  message: z.string().optional(),
});

export type Attendance = z.infer<typeof AttendanceSchema>;

export type AttendanceHistoryItem = z.infer<typeof AttendanceHistoryItemSchema>;
export type AttendanceHistory = z.infer<typeof AttendanceHistorySchema>;

export type ManualAttendanceRequest = z.infer<typeof ManualAttendanceRequestSchema>;
export type QRAttendanceRequest = z.infer<typeof QRAttendanceRequestSchema>;

export type OfflineAttendanceSyncResponse = z.infer<
  typeof OfflineAttendanceSyncResponseSchema
>;

import { z } from "zod";

export const FileDataSchema = z.object({
  uri: z.string().optional(),
  url: z.string().optional(),
  name: z.string(),
  size: z.number().optional(),
  type: z.string().optional(),
  mimeType: z.string().optional(),
});

export const ReportTypeSchema = z.enum(["daily", "weekly", "monthly", "terminal"]);

export const ReportTemplateSchema = z.object({
  path: z.string(),
  url: z.string(),
});

export const ReportTemplatesSchema = z.object({
  daily: ReportTemplateSchema.nullable(),
  weekly: ReportTemplateSchema.nullable(),
  monthly: ReportTemplateSchema.nullable(),
  terminal: ReportTemplateSchema.nullable(),
});

export const ReportStatusSchema = z.enum(["pending", "approved", "rejected"]);

export const ReportAssignmentSchema = z.object({
  id: z.number(),
  title: z.string(),
  type: ReportTypeSchema,
  dueAt: z.string().nullable(),
  allowLateSubmission: z.boolean(),
  submitted: z.boolean(),
  report: z.any().nullable().optional(),
});

export const BaseReportSchema = z.object({
  id: z.number(),

  type: ReportTypeSchema,

  assignment: z
    .object({
      id: z.number(),
      title: z.string(),
      allowLateSubmission: z.boolean(),
    })
    .nullable()
    .optional(),

  submittedAt: z.string(),
  deadline: z.string().nullable().optional(),
  isLate: z.boolean(),

  documents: z
    .array(FileDataSchema)
    .min(1, "Upload at least 1 document.")
    .max(3, "Upload at most 3 documents."),

  status: ReportStatusSchema,

  reviewedBy: z.string().nullable().optional(),
  reviewedAt: z.string().nullable().optional(),
  feedback: z.string().nullable().optional(),
});

export const StudentReportSchema = BaseReportSchema.extend({
  role: z.literal("student"),
});

export const SupervisorReportSchema = BaseReportSchema.extend({
  role: z.literal("supervisor"),
  studentId: z.number(),
  ojtId: z.number(),

  student: z
    .object({
      id: z.number(),
      fullName: z.string(),
      email: z.string(),
      user_id: z.string().optional(),
      profilePicture: z.string().nullable(),
    })
    .nullable()
    .optional(),
});

export const ReportSchema = z.discriminatedUnion("role", [
  StudentReportSchema,
  SupervisorReportSchema,
]);

export const CreateReportFormSchema = z.object({
  reportAssignmentId: z.coerce.number().positive(),
  documents: BaseReportSchema.shape.documents,
});

export const UpdateReportFormSchema = BaseReportSchema;

export const ReviewReportRequestSchema = z.object({
  status: z.enum(["approved", "rejected"]).optional(),
  feedback: z.string().optional(),
});

export const CreateReportRequestSchema = z.instanceof(FormData);
export const UpdateReportRequestSchema = z.instanceof(FormData);

export const DeleteReportRequestSchema = BaseReportSchema.pick({ id: true });

export const ReportsResponseSchema = z.array(ReportSchema);
export const ReportResponseSchema = ReportSchema;
export const ReportAssignmentsResponseSchema = z.array(ReportAssignmentSchema);

export const ReportSummaryResponseSchema = z.object({
  total: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  approved: z.number().int().nonnegative(),
  rejected: z.number().int().nonnegative(),
});

export type ReportType = z.infer<typeof ReportTypeSchema>;
export type ReportTemplates = z.infer<typeof ReportTemplatesSchema>;
export type ReportStatus = z.infer<typeof ReportStatusSchema>;

export type Report = z.infer<typeof ReportSchema>;
export type ReportSummaryResponse = z.infer<typeof ReportSummaryResponseSchema>;
export type ReportAssignment = z.infer<typeof ReportAssignmentSchema>;

export type CreateReportRequest = z.infer<typeof CreateReportRequestSchema>;
export type UpdateReportRequest = z.infer<typeof UpdateReportRequestSchema>;
export type ReviewReportRequest = z.infer<typeof ReviewReportRequestSchema>;
export type DeleteReportRequest = z.infer<typeof DeleteReportRequestSchema>;

export type CreateReportForm = z.input<typeof CreateReportFormSchema>;
export type UpdateReportForm = z.input<typeof UpdateReportFormSchema>;
export type FileData = z.input<typeof FileDataSchema>;

import { ReportType } from "@/schemas/report.schema";
import { MaterialColorName } from "@/types/color.types";

export const REPORT_TYPES_COLORS = {
  daily: "blue",
  weekly: "teal",
  monthly: "deepPurple",
  terminal: "deepOrange",
} as const satisfies Record<ReportType, MaterialColorName>;

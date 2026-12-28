import { AppFormInstance } from "@/form/hook";
import {
  ReportStatusSchema,
  ReportTypeSchema,
  UpdateReportForm,
} from "@/schemas/report.schema";
import { capitalize } from "@/utils/string.utils";

type ReportFormValues = UpdateReportForm;

type ReportFieldNames = keyof ReportFormValues;

type Props<TFormData extends Partial<ReportFormValues> = ReportFormValues> = {
  form: AppFormInstance<TFormData>;
  fields?: ReportFieldNames[];
  readOnlyFields?: string[];
  editable?: boolean;
};

export function ReportFields<
  TFormData extends Partial<ReportFormValues> = ReportFormValues,
>({ form, fields, readOnlyFields, editable = true }: Props<TFormData>) {
  const show = (name: ReportFieldNames) => fields === undefined || fields.includes(name);

  const isReadOnly = (name: string) => readOnlyFields?.includes(name) || !editable;

  return (
    <>
      {show("type") && (
        <form.AppField name="type">
          {(field) => (
            <field.Select
              mode={isReadOnly("type") ? "view" : "edit"}
              label="Type"
              icon="file-document-multiple-outline"
              options={ReportTypeSchema.options.map((type) => ({
                label: capitalize(type),
                value: type,
              }))}
              disabled={isReadOnly("type")}
            />
          )}
        </form.AppField>
      )}

      {show("deadline") && (
        <form.AppField name="deadline">
          {(field) => (
            <field.DateTimePicker
              type="date"
              mode={isReadOnly("deadline") ? "view" : "edit"}
              label="Deadline"
              icon="calendar-clock-outline"
              disabled={isReadOnly("deadline")}
            />
          )}
        </form.AppField>
      )}

      {show("documents") && (
        <form.AppField name="documents">
          {(field) => (
            <field.FileField
              mode={isReadOnly("documents") ? "view" : "edit"}
              label="Documents"
              icon="file-outline"
              accept="application/pdf"
              maxFiles={3}
              disabled={isReadOnly("documents")}
            />
          )}
        </form.AppField>
      )}

      {show("status") && (
        <form.AppField name="status">
          {(field) => (
            <field.Select
              mode={isReadOnly("status") ? "view" : "edit"}
              label="Status"
              icon="information-outline"
              options={ReportStatusSchema.options.map((status) => ({
                label: capitalize(status),
                value: status,
              }))}
              disabled={isReadOnly("status")}
            />
          )}
        </form.AppField>
      )}

      {show("reviewedBy") && (
        <form.AppField name="reviewedBy">
          {(field) => (
            <field.Field
              mode={isReadOnly("reviewedBy") ? "view" : "edit"}
              label="Reviewed By"
              icon="account-check-outline"
              disabled={isReadOnly("reviewedBy")}
            />
          )}
        </form.AppField>
      )}

      {show("reviewedAt") && (
        <form.AppField name="reviewedAt">
          {(field) => (
            <field.DateTimePicker
              type="datetime"
              mode={isReadOnly("reviewedAt") ? "view" : "edit"}
              label="Reviewed At"
              icon="clock-check-outline"
              disabled={isReadOnly("reviewedAt")}
            />
          )}
        </form.AppField>
      )}

      {show("feedback") && (
        <form.AppField name="feedback">
          {(field) => (
            <field.Field
              mode={isReadOnly("feedback") ? "view" : "edit"}
              label="Feedback"
              autoCapitalize="sentences"
              maxLength={1000}
              icon="comment-text-outline"
              disabled={isReadOnly("feedback")}
            />
          )}
        </form.AppField>
      )}
    </>
  );
}

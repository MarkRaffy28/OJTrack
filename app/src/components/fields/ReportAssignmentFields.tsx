import { z } from "zod";

import { AppFormInstance } from "@/form/hook";
import { ReportAssignmentSchema, ReportTypeSchema } from "@/schemas/report.schema";
import { capitalize } from "@/utils/string.utils";

type ReportAssignmentFormValues = z.infer<typeof ReportAssignmentSchema>;

type ReportAssignmentFieldNames = keyof ReportAssignmentFormValues;

type Props<
  TFormData extends Partial<ReportAssignmentFormValues> = ReportAssignmentFormValues,
> = {
  form: AppFormInstance<TFormData>;
  fields?: ReportAssignmentFieldNames[];
  readOnlyFields?: string[];
  editable?: boolean;
};

export function ReportAssignmentFields<
  TFormData extends Partial<ReportAssignmentFormValues> = ReportAssignmentFormValues,
>({ form, fields, readOnlyFields, editable = true }: Props<TFormData>) {
  const show = (name: ReportAssignmentFieldNames) =>
    fields === undefined || fields.includes(name);

  const isReadOnly = (name: string) => readOnlyFields?.includes(name) || !editable;

  return (
    <>
      {show("title") && (
        <form.AppField name="title">
          {(field) => (
            <field.Field
              mode={isReadOnly("title") ? "view" : "edit"}
              label="Title"
              icon="format-title"
              disabled={isReadOnly("title")}
            />
          )}
        </form.AppField>
      )}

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

      {show("dueAt") && (
        <form.AppField name="dueAt">
          {(field) => (
            <field.DateTimePicker
              type="datetime"
              mode={isReadOnly("dueAt") ? "view" : "edit"}
              label="Due At"
              icon="calendar-clock-outline"
              disabled={isReadOnly("dueAt")}
            />
          )}
        </form.AppField>
      )}

      {show("allowLateSubmission") && (
        <form.AppField name="allowLateSubmission">
          {(field) => (
            <field.Select
              mode={isReadOnly("allowLateSubmission") ? "view" : "edit"}
              label="Late Submission Allowed"
              icon="clock-alert-outline"
              options={[
                { label: "Yes", value: true },
                { label: "No", value: false },
              ]}
              disabled={isReadOnly("allowLateSubmission")}
            />
          )}
        </form.AppField>
      )}
    </>
  );
}

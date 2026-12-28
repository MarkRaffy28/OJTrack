import { AppFormInstance } from "@/form/hook";
import { AttendanceBase, AttendanceHistoryItemResponse } from "@/schemas/attendance.schema";
import { useAuthOjt } from "@/store/auth.store";
import { getAttendanceStatus } from "@/utils/attendance.utils";

type AttendanceFormValues = AttendanceHistoryItemResponse;

type AttendanceFieldNames = keyof AttendanceFormValues;

type Props<TFormData extends Partial<AttendanceFormValues>> = {
  form: AppFormInstance<TFormData>;
  fields?: AttendanceFieldNames[];
  readOnlyFields?: AttendanceFieldNames[];
  editable?: boolean;
};

export function AttendanceFields<TFormData extends Partial<AttendanceFormValues>>({
  form,
  fields,
  readOnlyFields,
  editable = false,
}: Props<TFormData>) {
  const ojt = useAuthOjt();
  const office = ojt?.office ?? null;
  const attendance = form.state.values as AttendanceBase;

  const show = (name: AttendanceFieldNames) =>
    fields === undefined || fields.includes(name);

  const isReadOnly = (name: AttendanceFieldNames) =>
    readOnlyFields?.includes(name) || !editable;

  return (
    <>
      {show("date") && (
        <form.AppField name="date">
          {(field) => (
            <field.DateTimePicker
              type="date"
              mode={isReadOnly("date") ? "view" : "edit"}
              label="Date"
              icon="calendar-outline"
              disabled={isReadOnly("date")}
            />
          )}
        </form.AppField>
      )}

      {show("morningIn") && (
        <form.AppField name="morningIn">
          {(field) => (
            <field.DateTimePicker
              type="time"
              mode={isReadOnly("morningIn") ? "view" : "edit"}
              label="Morning In"
              icon="weather-sunny"
              disabled={isReadOnly("morningIn")}
              attendanceStatus={getAttendanceStatus(attendance, office, "morningIn")}
            />
          )}
        </form.AppField>
      )}

      {show("morningOut") && (
        <form.AppField name="morningOut">
          {(field) => (
            <field.DateTimePicker
              type="time"
              mode={isReadOnly("morningOut") ? "view" : "edit"}
              label="Morning Out"
              icon="weather-sunny-off"
              disabled={isReadOnly("morningOut")}
              attendanceStatus={getAttendanceStatus(attendance, office, "morningOut")}
            />
          )}
        </form.AppField>
      )}

      {show("afternoonIn") && (
        <form.AppField name="afternoonIn">
          {(field) => (
            <field.DateTimePicker
              type="time"
              mode={isReadOnly("afternoonIn") ? "view" : "edit"}
              label="Afternoon In"
              icon="weather-sunny"
              disabled={isReadOnly("afternoonIn")}
              attendanceStatus={getAttendanceStatus(attendance, office, "afternoonIn")}
            />
          )}
        </form.AppField>
      )}

      {show("afternoonOut") && (
        <form.AppField name="afternoonOut">
          {(field) => (
            <field.DateTimePicker
              type="time"
              mode={isReadOnly("afternoonOut") ? "view" : "edit"}
              label="Afternoon Out"
              icon="weather-sunny-off"
              disabled={isReadOnly("afternoonOut")}
              attendanceStatus={getAttendanceStatus(attendance, office, "afternoonOut")}
            />
          )}
        </form.AppField>
      )}

      {show("totalHours") && (
        <form.AppField name="totalHours">
          {(field) => (
            <field.Field
              mode={isReadOnly("totalHours") ? "view" : "edit"}
              label="Total Hours"
              icon="clock-outline"
            />
          )}
        </form.AppField>
      )}
    </>
  );
}

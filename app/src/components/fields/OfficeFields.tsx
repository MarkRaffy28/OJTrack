import { AppFormInstance } from "@/form/hook";
import { Office } from "@/schemas/office.schema";

type OfficeFormValues = Office;

type OfficeFieldNames = keyof OfficeFormValues;

type Props<TFormData extends OfficeFormValues> = {
  form: AppFormInstance<TFormData>;
  fields?: OfficeFieldNames[];
  readOnlyFields?: OfficeFieldNames[];
  editable?: boolean;
};

export function OfficeFields<TFormData extends OfficeFormValues>({
  form,
  fields,
  readOnlyFields,
  editable = true,
}: Props<TFormData>) {
  const show = (name: OfficeFieldNames) =>
    fields === undefined || fields.includes(name);

  const isReadOnly = (name: OfficeFieldNames) =>
    readOnlyFields?.includes(name) || !editable;

  return (
    <>
      {show("name") && (
        <form.AppField name="name">
          {(field) => (
            <field.Field
              mode={isReadOnly("name") ? "view" : "edit"}
              label="Name"
              icon="domain"
              disabled={isReadOnly("name")}
            />
          )}
        </form.AppField>
      )}

      {show("address") && (
        <form.AppField name="address">
          {(field) => (
            <field.Field
              mode={isReadOnly("address") ? "view" : "edit"}
              label="Address"
              icon="map-marker-outline"
              disabled={isReadOnly("address")}
            />
          )}
        </form.AppField>
      )}

      {show("contactEmail") && (
        <form.AppField name="contactEmail">
          {(field) => (
            <field.Field
              mode={isReadOnly("contactEmail") ? "view" : "edit"}
              label="Contact Email"
              icon="email-outline"
              disabled={isReadOnly("contactEmail")}
            />
          )}
        </form.AppField>
      )}

      {show("contactPhone") && (
        <form.AppField name="contactPhone">
          {(field) => (
            <field.Field
              mode={isReadOnly("contactPhone") ? "view" : "edit"}
              label="Contact Phone"
              icon="phone-outline"
              disabled={isReadOnly("contactPhone")}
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
            />
          )}
        </form.AppField>
      )}

      {show("overtimeCutoff") && (
        <form.AppField name="overtimeCutoff">
          {(field) => (
            <field.DateTimePicker
              type="time"
              mode={isReadOnly("overtimeCutoff") ? "view" : "edit"}
              label="Overtime Cutoff"
              icon="clock-end"
              disabled={isReadOnly("overtimeCutoff")}
            />
          )}
        </form.AppField>
      )}

      {show("overtimeMinutes") && (
        <form.AppField name="overtimeMinutes">
          {(field) => (
            <field.Field
              mode={isReadOnly("overtimeMinutes") ? "view" : "edit"}
              label="Overtime Minutes"
              icon="timer-outline"
              disabled={isReadOnly("overtimeMinutes")}
            />
          )}
        </form.AppField>
      )}

      {show("allowSaturdayAttendance") && (
        <form.AppField name="allowSaturdayAttendance">
          {(field) => (
            <field.Field
              mode={isReadOnly("allowSaturdayAttendance") ? "view" : "edit"}
              label="Allow Saturday Attendance"
              icon="calendar-weekend-outline"
              disabled={isReadOnly("allowSaturdayAttendance")}
            />
          )}
        </form.AppField>
      )}

      {show("allowSundayAttendance") && (
        <form.AppField name="allowSundayAttendance">
          {(field) => (
            <field.Field
              mode={isReadOnly("allowSundayAttendance") ? "view" : "edit"}
              label="Allow Sunday Attendance"
              icon="calendar-weekend-outline"
              disabled={isReadOnly("allowSundayAttendance")}
            />
          )}
        </form.AppField>
      )}
    </>
  );
}

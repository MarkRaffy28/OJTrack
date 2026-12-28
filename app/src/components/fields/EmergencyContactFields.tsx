import { AppFormInstance } from "@/form/hook";
import { EmergencyContact } from "@/schemas/user.schema";

type EmergencyContactFormValues = Pick<
  EmergencyContact,
  "name" | "relationship" | "contactNumber" | "address"
>;

type EmergencyContactFieldNames = keyof EmergencyContactFormValues;

type Props<TFormData extends { emergencyContact?: EmergencyContactFormValues }> = {
  form: AppFormInstance<TFormData>;
  fields?: EmergencyContactFieldNames[];
  readOnlyFields?: EmergencyContactFieldNames[];
  editable?: boolean;
};

export function EmergencyContactFields<
  TFormData extends { emergencyContact?: EmergencyContactFormValues },
>({ form, fields, readOnlyFields, editable = true }: Props<TFormData>) {
  const show = (name: EmergencyContactFieldNames) =>
    fields === undefined || fields.includes(name);

  const isReadOnly = (name: EmergencyContactFieldNames) =>
    readOnlyFields?.includes(name) || !editable;

  return (
    <>
      {show("name") && (
        <form.AppField name="emergencyContact.name">
          {(field) => (
            <field.Field
              mode={isReadOnly("name") ? "view" : "edit"}
              label="Full Name"
              placeholder="Enter emergency contact's full name"
              autoCapitalize="words"
              maxLength={210}
              icon="account-outline"
              disabled={isReadOnly("name")}
            />
          )}
        </form.AppField>
      )}

      {show("relationship") && (
        <form.AppField name="emergencyContact.relationship">
          {(field) => (
            <field.Field
              mode={isReadOnly("relationship") ? "view" : "edit"}
              label="Relationship"
              placeholder="e.g. Mother, Father, Guardian"
              autoCapitalize="words"
              maxLength={50}
              icon="account-group-outline"
              disabled={isReadOnly("relationship")}
            />
          )}
        </form.AppField>
      )}

      {show("contactNumber") && (
        <form.AppField name="emergencyContact.contactNumber">
          {(field) => (
            <field.Field
              mode={isReadOnly("contactNumber") ? "view" : "edit"}
              label="Contact Number"
              placeholder="Enter emergency contact's number"
              autoCapitalize="none"
              autoComplete="tel"
              maxLength={11}
              icon="phone-outline"
              keyboardType="phone-pad"
              disabled={isReadOnly("contactNumber")}
            />
          )}
        </form.AppField>
      )}

      {show("address") && (
        <form.AppField name="emergencyContact.address">
          {(field) => (
            <field.Field
              mode={isReadOnly("address") ? "view" : "edit"}
              label="Contact Address"
              placeholder="Enter emergency contact's address"
              autoCapitalize="words"
              maxLength={255}
              icon="map-marker-outline"
              disabled={isReadOnly("address")}
            />
          )}
        </form.AppField>
      )}
    </>
  );
}

import { router } from "expo-router";
import { AppFormInstance } from "@/form/hook";
import { BaseUser } from "@/schemas/user.schema";
import { useAuthUser } from "@/store/auth.store";

type ContactFormValues = Pick<
  BaseUser,
  "homeAddress" | "presentAddress" | "contactNumber" | "email"
>;

type ContactFieldNames = keyof ContactFormValues;

type Props<TFormData extends Partial<ContactFormValues>> = {
  form: AppFormInstance<TFormData>;
  fields?: ContactFieldNames[];
  readOnlyFields?: ContactFieldNames[];
  editable?: boolean;
};

export function ContactFields<TFormData extends Partial<ContactFormValues>>({
  form,
  fields,
  readOnlyFields,
  editable = true,
}: Props<TFormData>) {
  const user = useAuthUser();

  const show = (name: ContactFieldNames) => fields === undefined || fields.includes(name);

  const isReadOnly = (name: ContactFieldNames) =>
    readOnlyFields?.includes(name) || !editable;

  return (
    <>
      {show("homeAddress") && (
        <form.AppField name="homeAddress">
          {(field) => (
            <field.Field
              mode={isReadOnly("homeAddress") ? "view" : "edit"}
              label="Home Address"
              autoCapitalize="words"
              maxLength={255}
              icon="home-outline"
              disabled={isReadOnly("homeAddress")}
            />
          )}
        </form.AppField>
      )}

      {show("presentAddress") && (
        <form.AppField name="presentAddress">
          {(field) => (
            <field.Field
              mode={isReadOnly("presentAddress") ? "view" : "edit"}
              label="Present Address"
              autoCapitalize="words"
              maxLength={255}
              icon="map-marker-outline"
              disabled={isReadOnly("presentAddress")}
            />
          )}
        </form.AppField>
      )}

      {show("contactNumber") && (
        <form.AppField name="contactNumber">
          {(field) => (
            <field.Field
              mode={isReadOnly("contactNumber") ? "view" : "edit"}
              label="Contact Number"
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

      {show("email") && (
        <form.AppField name="email">
          {(field) => (
            <field.Field
              mode={isReadOnly("email") ? "view" : "edit"}
              label="Email"
              autoCapitalize="none"
              autoComplete="email"
              maxLength={100}
              icon="email-outline"
              keyboardType="email-address"
              disabled={isReadOnly("email")}
              verified={!!user?.emailVerifiedAt}
              onVerifyPress={() => router.navigate("/profile/verify-email")}
            />
          )}
        </form.AppField>
      )}
    </>
  );
}

import { useState } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { Appbar, Tooltip } from "react-native-paper";
import { useMutation } from "@tanstack/react-query";

import { api } from "@/api";
import { AppKeyboardAvoidingView } from "@/components/ui/AppKeyboardAvoidingView";
import { AppView } from "@/components/ui/AppView";
import { EmergencyContactFields } from "@/components/fields/EmergencyContactFields";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";

import { useAppForm } from "@/form/hook";
import { useRefreshUser } from "@/hooks/useRefreshUser";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { UpdateEmergencyContactRequestSchema } from "@/schemas/user.schema";
import { useAuthUser, useUpdateUser } from "@/store/auth.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { getApiErrorMessage } from "@/utils/api.util";

export default function EmergencyContactScreen() {
  const showSnackbar = useShowSnackbar();
  const { goBack } = useBackNavigation();

  const user = useAuthUser();
  const updateUser = useUpdateUser();

  const { refreshing, refreshUser } = useRefreshUser();

  const [isEditing, setIsEditing] = useState(false);

  const isStudent = user?.role === "student";

  const primaryContacts = isStudent
    ? (user?.emergencyContacts?.filter((contact) => contact.isPrimary) ?? [])
    : [];

  // prettier-ignore
  const primaryEmergencyContact = primaryContacts.length > 0
    ? primaryContacts.reduce((max, contact) => (contact.id > max.id ? contact : max))
    : undefined;

  const defaultValues = {
    emergencyContact: {
      name: primaryEmergencyContact?.name ?? "",
      relationship: primaryEmergencyContact?.relationship ?? "",
      contactNumber: primaryEmergencyContact?.contactNumber ?? "",
      address: primaryEmergencyContact?.address ?? "",
    },
  };

  const mutation = useMutation({
    mutationFn: api.updateEmergencyContact,
    onSuccess: (data) => {
      updateUser(data.user);

      setIsEditing(false);
      showSnackbar("Emergency contact updated successfully");
    },
  });

  const form = useAppForm({
    defaultValues,
    validators: {
      onMount: UpdateEmergencyContactRequestSchema,
      onChange: UpdateEmergencyContactRequestSchema,
      onSubmit: UpdateEmergencyContactRequestSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        await mutation.mutateAsync(value);
      } catch (error) {
        form.setErrorMap({ onSubmit: getApiErrorMessage(error) });
      }
    },
  });

  const handleSubmit = () => {
    if (JSON.stringify(form.state.values) === JSON.stringify(defaultValues)) {
      setIsEditing(false);
      showSnackbar("No changes to save.");

      return;
    }

    form.handleSubmit();
  };

  return (
    <SafeView>
      <form.AppForm>
        <Appbar.Header elevated statusBarHeight={0}>
          <Appbar.BackAction onPress={() => goBack("/(tabs)/profile")} />
          <Appbar.Content title="Emergency Contact" />

          <RefreshButton refreshing={refreshing} onPress={refreshUser} />

          <Tooltip title={isEditing ? "Save Changes" : "Edit"}>
            <Appbar.Action
              icon={isEditing ? "check" : "pencil"}
              onPress={isEditing ? handleSubmit : () => setIsEditing(true)}
              disabled={isEditing && mutation.isPending}
            />
          </Tooltip>
        </Appbar.Header>

        <AppKeyboardAvoidingView>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={refreshUser} />
            }
          >
            <AppView>
              <EmergencyContactFields form={form} editable={isEditing} />

              <form.ErrorMessage />
            </AppView>
          </ScrollView>
        </AppKeyboardAvoidingView>
      </form.AppForm>
    </SafeView>
  );
}

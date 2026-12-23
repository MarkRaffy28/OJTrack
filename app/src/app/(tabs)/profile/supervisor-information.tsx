import { useEffect } from "react";
import { RefreshControl, ScrollView } from "react-native";
import { Appbar, Card, Text } from "react-native-paper";

import { AppView } from "@/components/ui/AppView";
import { SupervisorFields } from "@/components/fields/SupervisorFields";
import { OfficeFields } from "@/components/fields/OfficeFields";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";

import { useAppForm } from "@/form/hook";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { useAuthUser } from "@/store/auth.store";
import { useRefreshUser } from "@/hooks/useRefreshUser";
import { SupervisorUser } from "@/schemas/user.schema";

export default function SupervisorInformationScreen() {
  const user = useAuthUser() as SupervisorUser | null;

  const { goBack } = useBackNavigation();
  const { refreshing, refreshUser } = useRefreshUser();

  useEffect(() => {
    refreshUser();
  }, []);

  const supervisorDetail = user?.supervisorDetail;
  const office = supervisorDetail?.office;

  const supervisorForm = useAppForm({
    defaultValues: {
      fullName: user?.fullName ?? "",
      position: supervisorDetail?.position ?? "",
      email: user?.email ?? "",
      contactNumber: user?.contactNumber ?? "",
    },
  });

  const officeForm = useAppForm({
    defaultValues: {
      name: office?.name ?? "",
      address: office?.address ?? "",
      contactEmail: office?.contactEmail ?? "",
      contactPhone: office?.contactPhone ?? "",
      morningIn: office?.morningIn ?? "",
      morningOut: office?.morningOut ?? "",
      afternoonIn: office?.afternoonIn ?? "",
      afternoonOut: office?.afternoonOut ?? "",
      overtimeCutoff: office?.overtimeCutoff ?? "",
      overtimeMinutes: office?.overtimeMinutes ?? 15,
      allowSaturdayAttendance: office?.allowSaturdayAttendance ?? false,
      allowSundayAttendance: office?.allowSundayAttendance ?? false,
    },
  });

  useEffect(() => {
    supervisorForm.reset({
      fullName: user?.fullName ?? "",
      position: supervisorDetail?.position ?? "",
      email: user?.email ?? "",
      contactNumber: user?.contactNumber ?? "",
    });

    officeForm.reset({
      name: office?.name ?? "",
      address: office?.address ?? "",
      contactEmail: office?.contactEmail ?? "",
      contactPhone: office?.contactPhone ?? "",
      morningIn: office?.morningIn ?? "",
      morningOut: office?.morningOut ?? "",
      afternoonIn: office?.afternoonIn ?? "",
      afternoonOut: office?.afternoonOut ?? "",
      overtimeCutoff: office?.overtimeCutoff ?? "",
      overtimeMinutes: office?.overtimeMinutes ?? 15,
      allowSaturdayAttendance: office?.allowSaturdayAttendance ?? false,
      allowSundayAttendance: office?.allowSundayAttendance ?? false,
    });
  }, [user, supervisorDetail, office, supervisorForm, officeForm]);

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.BackAction onPress={() => goBack("/(tabs)/profile")} />
        <Appbar.Content title="Supervisor Information" />

        <RefreshButton refreshing={refreshing} onPress={refreshUser} />
      </Appbar.Header>

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refreshUser} />
        }
      >
        <AppView bottomInset>
          {/* Supervisor Details Section */}
          <Card style={{ marginBottom: 16 }}>
            <Card.Title title="Supervisor Details" />
            <Card.Content>
              <supervisorForm.AppForm>
                <SupervisorFields form={supervisorForm} editable={false} />
              </supervisorForm.AppForm>
            </Card.Content>
          </Card>

          {/* Assigned Office Section */}
          <Card style={{ marginBottom: 16 }}>
            <Card.Title title="Assigned Office Details" />
            <Card.Content>
              {office ? (
                <officeForm.AppForm>
                  <OfficeFields form={officeForm} editable={false} />
                </officeForm.AppForm>
              ) : (
                <Text variant="bodyMedium" style={{ opacity: 0.7 }}>
                  No office assigned yet
                </Text>
              )}
            </Card.Content>
          </Card>

          <Text style={{ textAlign: "center", marginVertical: 8, opacity: 0.7 }}>
            Supervisor & office details are managed by the institution
          </Text>
        </AppView>
      </ScrollView>
    </SafeView>
  );
}

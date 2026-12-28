import { useEffect } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";
import { Appbar, Avatar, Text, Card, Icon } from "react-native-paper";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";
import { AppView } from "@/components/ui/AppView";
import { OJTDetailFields } from "@/components/fields/OJTDetailFields";
import { SupervisorFields } from "@/components/fields/SupervisorFields";
import { OfficeFields } from "@/components/fields/OfficeFields";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";
import { StatusPlaceholder } from "@/components/ui/StatusPlaceholder";

import { ICON_SIZES } from "@/constants/icons.constants";
import { useAppForm } from "@/form/hook";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useRefresh } from "@/hooks/useRefresh";
import { useBackNavigation } from "@/hooks/useBackNavigation";
import { OJT } from "@/schemas/ojt.schema";
import { useAuthOjt, useUpdateOjt } from "@/store/auth.store";
import { useTheme } from "@/store/settings.store";
import { getApiErrorMessage } from "@/utils/api.utils";

export default function OJTInformationScreen() {
  const { isOnline } = useNetworkStatus();
  const { goBack } = useBackNavigation();

  const storedOjt = useAuthOjt();
  const theme = useTheme();
  const updateOjt = useUpdateOjt();

  const {
    data: fetchedOjt,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<OJT>({
    queryKey: ["ojt"],
    queryFn: api.getOJT,
  });

  useEffect(() => {
    if (fetchedOjt) {
      updateOjt(fetchedOjt);
    }
  }, [fetchedOjt, updateOjt]);

  const { refreshing, refresh } = useRefresh({
    onRefresh: async () => {
      await refetch();
    },
  });

  const ojt = storedOjt ?? fetchedOjt;

  const ojtForm = useAppForm({
    defaultValues: {
      academicYear: ojt?.academicYear ?? "",
      term: ojt?.term ?? "1st",
      requiredHours: ojt?.requiredHours ?? 0,
      renderedHours: ojt?.renderedHours ?? 0,
      status: ojt?.status ?? "pending",
      startDate: ojt?.startDate ?? "",
      endDate: ojt?.endDate ?? "",
    },
  });

  const officeForm = useAppForm({
    defaultValues: {
      name: ojt?.office?.name ?? "",
      address: ojt?.office?.address ?? "",
      contactEmail: ojt?.office?.contactEmail ?? "",
      contactPhone: ojt?.office?.contactPhone ?? "",
      morningIn: ojt?.office?.morningIn ?? "",
      morningOut: ojt?.office?.morningOut ?? "",
      afternoonIn: ojt?.office?.afternoonIn ?? "",
      afternoonOut: ojt?.office?.afternoonOut ?? "",
      overtimeCutoff: ojt?.office?.overtimeCutoff ?? "",
      overtimeMinutes: ojt?.office?.overtimeMinutes ?? 15,
      allowSaturdayAttendance: ojt?.office?.allowSaturdayAttendance ?? false,
      allowSundayAttendance: ojt?.office?.allowSundayAttendance ?? false,
    },
  });

  const supervisorForm = useAppForm({
    defaultValues: {
      fullName: ojt?.supervisor?.fullName ?? "",
      position: ojt?.supervisor?.supervisorDetail?.position ?? "",
      email: ojt?.supervisor?.email ?? "",
      contactNumber: ojt?.supervisor?.contactNumber ?? "",
    },
  });

  useEffect(() => {
    if (!ojt) return;

    ojtForm.reset({
      academicYear: ojt.academicYear,
      term: ojt.term,
      requiredHours: ojt.requiredHours,
      renderedHours: ojt.renderedHours,
      status: ojt.status,
      startDate: ojt.startDate ?? "",
      endDate: ojt.endDate ?? "",
    });

    officeForm.reset({
      name: ojt.office?.name ?? "",
      address: ojt.office?.address ?? "",
      contactEmail: ojt.office?.contactEmail ?? "",
      contactPhone: ojt.office?.contactPhone ?? "",
      morningIn: ojt.office?.morningIn ?? "",
      morningOut: ojt.office?.morningOut ?? "",
      afternoonIn: ojt.office?.afternoonIn ?? "",
      afternoonOut: ojt.office?.afternoonOut ?? "",
      overtimeCutoff: ojt.office?.overtimeCutoff ?? "",
      overtimeMinutes: ojt.office?.overtimeMinutes ?? 15,
      allowSaturdayAttendance: ojt.office?.allowSaturdayAttendance ?? false,
      allowSundayAttendance: ojt.office?.allowSundayAttendance ?? false,
    });

    supervisorForm.reset({
      fullName: ojt.supervisor?.fullName ?? "",
      position: ojt.supervisor?.supervisorDetail?.position ?? "",
      email: ojt.supervisor?.email ?? "",
      contactNumber: ojt.supervisor?.contactNumber ?? "",
    });
  }, [ojt, ojtForm, officeForm, supervisorForm]);

  const appbar = () => (
    <Appbar.Header elevated statusBarHeight={0}>
      <Appbar.BackAction onPress={() => goBack("/profile")} />
      <Appbar.Content title="OJT Information" />

      <RefreshButton refreshing={refreshing} onPress={refresh} rightInset />
    </Appbar.Header>
  );

  const sectionIcon = (icon: string) => () => (
    <Avatar.Icon
      icon={icon}
      size={ICON_SIZES["2xl"]}
      color={theme.colors.onPrimaryContainer}
      style={{ backgroundColor: theme.colors.primaryContainer }}
    />
  );

  if (isError && !ojt) {
    return (
      <SafeView>
        {appbar()}

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={refresh} />
          }
        >
          <StatusPlaceholder
            type="error"
            title="Failed to fetch OJT Information"
            description={getApiErrorMessage(error)}
          />
        </ScrollView>
      </SafeView>
    );
  }

  return (
    <SafeView>
      {appbar()}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={refresh} />
        }
      >
        <AppView bottomInset>
          <View>
            {isLoading && !ojt ? (
              <StatusPlaceholder type="loading" />
            ) : !ojt && (!isOnline || isError) ? (
              <StatusPlaceholder
                type={!isOnline ? "offline" : "error"}
                title={
                  !isOnline
                    ? "You're offline"
                    : "Failed to fetch OJT Information"
                }
                description={
                  !isOnline
                    ? "Check your internet connection and try again."
                    : getApiErrorMessage(error)
                }
                actionLabel="Retry"
                onRefresh={refresh}
              />
            ) : (
              <View>
                {!isOnline && (
                  <StatusPlaceholder
                    compact
                    type="offline"
                    title="You're offline"
                    description="Showing your previously loaded OJT information."
                  />
                )}
  
                {/* OJT Details Section */}
                <Card style={styles.card}>
                  <Card.Title
                    title="OJT Details"
                    left={sectionIcon("briefcase-outline")}
                  />
                  <Card.Content>
                    <ojtForm.AppForm>
                      <OJTDetailFields form={ojtForm} editable={false} />
                    </ojtForm.AppForm>
                  </Card.Content>
                </Card>

                {/* Office Details Section */}
                <Card style={styles.card}>
                  <Card.Title title="Office Details" left={sectionIcon("domain")} />
                  <Card.Content>
                    {ojt?.office ? (
                      <officeForm.AppForm>
                        <OfficeFields form={officeForm} editable={false} />
                      </officeForm.AppForm>
                    ) : (
                      <StatusPlaceholder
                        compact
                        type="info"
                        title="No Office Assigned"
                        description="Your OJT does not have an assigned office yet."
                      />
                    )}
                  </Card.Content>
                </Card>

                {/* Supervisor Details Section */}
                <Card style={styles.card}>
                  <Card.Title
                    title="Supervisor Details"
                    left={sectionIcon("account-tie-outline")}
                  />
                  <Card.Content>
                    {ojt?.supervisor ? (
                      <supervisorForm.AppForm>
                        <SupervisorFields form={supervisorForm} editable={false} />
                      </supervisorForm.AppForm>
                    ) : (
                      <StatusPlaceholder
                        compact
                        type="info"
                        title="No Supervisor Assigned"
                        description="Your OJT does not have an assigned supervisor yet."
                      />
                    )}
                  </Card.Content>
                </Card>

                <View style={styles.footer}>
                  <Icon
                    source="information-outline"
                    size={ICON_SIZES.sm}
                    color={theme.colors.onSurfaceVariant}
                  />

                  <Text
                    variant="bodySmall"
                    style={[styles.footerText, { color: theme.colors.onSurfaceVariant }]}
                  >
                    Academic & OJT information are managed by the institution
                  </Text>
                </View>
              </View>
            )}
          </View>
        </AppView>
      </ScrollView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  loader: {
    marginVertical: 32,
  },
  card: {
    marginBottom: 16,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginVertical: 8,
  },
  footerText: {
    flexShrink: 1,
  },
});

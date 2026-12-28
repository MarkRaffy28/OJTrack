import { router } from "expo-router";
import { memo, useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Appbar, Card, Icon, Surface, Text } from "react-native-paper";
import { ScrollView } from "react-native-gesture-handler";
import { FlashList, ListRenderItem } from "@shopify/flash-list";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/api";
import { AppView } from "@/components/ui/AppView";
import { Chip } from "@/components/ui/Chip";
import { Dropdown, DropdownOption } from "@/components/ui/Dropdown";
import { RefreshButton } from "@/components/ui/RefreshButton";
import { SafeView } from "@/components/ui/SafeView";
import { StatusPlaceholder } from "@/components/ui/StatusPlaceholder";
import { Tabs } from "@/components/ui/Tabs";

import { ICON_SIZES } from "@/constants/icons.constants";
import { REPORT_TYPES_COLORS } from "@/constants/report.constants";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import { useRefresh } from "@/hooks/useRefresh";
import {
  Report,
  ReportAssignment,
  ReportStatus,
  ReportStatusSchema,
  ReportType,
  ReportTypeSchema,
} from "@/schemas/report.schema";
import { useTheme } from "@/store/settings.store";
import { useShowSnackbar } from "@/store/snackbar.store";
import { getApiErrorMessage } from "@/utils/api.utils";
import { formatDate } from "@/utils/date.utils";
import { capitalize } from "@/utils/string.utils";

type StatusFilter = "all" | ReportStatus;
type TypeFilter = "all" | ReportType;

const STATUS_OPTIONS: DropdownOption<StatusFilter>[] = [
  { value: "all", label: "All Statuses" },
  ...ReportStatusSchema.options.map((status) => ({
    value: status,
    label: capitalize(status),
  })),
];

const TYPE_OPTIONS: DropdownOption<TypeFilter>[] = [
  { value: "all", label: "All Types" },
  ...ReportTypeSchema.options.map((type) => ({
    value: type,
    label: capitalize(type),
  })),
];

const STATUS_TONES = {
  pending: "warning",
  approved: "success",
  rejected: "error",
} as const satisfies Record<ReportStatus, string>;

// Module-level so React Query and FlashList receive stable references.
const selectPending = (assignments: ReportAssignment[]) =>
  assignments.filter((assignment) => !assignment.submitted);

const keyExtractor = (item: { id: number }) => item.id.toString();

type StatCardProps = {
  icon: string;
  color: string;
  label: string;
  value: number;
};

const StatCard = memo(function StatCard({ icon, color, label, value }: StatCardProps) {
  const theme = useTheme();

  return (
    <Surface mode="flat" elevation={1} style={styles.statCard}>
      <View style={styles.row}>
        <Icon source={icon} size={ICON_SIZES.sm} color={color} />
        <Text variant="titleLarge">{value}</Text>
      </View>

      <Text
        variant="labelSmall"
        numberOfLines={1}
        style={{ color: theme.colors.onSurfaceVariant }}
      >
        {label}
      </Text>
    </Surface>
  );
});

function DateSlot({ label, date }: { label: string; date?: string | null }) {
  const theme = useTheme();

  return (
    <View style={styles.flex}>
      <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant }}>
        {label}
      </Text>

      <Text variant="bodyMedium">{date ? formatDate(date) : "—"}</Text>
    </View>
  );
}

function ReportTypeChip({ type }: { type: ReportType }) {
  const theme = useTheme();
  const backgroundColor = theme.colors.palette[REPORT_TYPES_COLORS[type]](100, 900);

  return <Chip text={capitalize(type)} size="small" style={{ backgroundColor }} />;
}

function ItemSeparator() {
  return <View style={styles.separator} />;
}

function EmptyState({ icon, message }: { icon: string; message: string }) {
  const theme = useTheme();

  return (
    <View style={styles.emptyState}>
      <Icon
        source={icon}
        size={ICON_SIZES["3xl"]}
        color={theme.colors.onSurfaceVariant}
      />

      <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
        {message}
      </Text>
    </View>
  );
}

type ReportListProps<T> = {
  data?: T[];
  renderItem: ListRenderItem<T>;
  isLoading: boolean;
  isError: boolean;
  isOnline: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  emptyIcon: string;
  emptyMessage: string;
};

function ReportList<T extends { id: number }>({
  data,
  renderItem,
  isLoading,
  isError,
  isOnline,
  refreshing,
  onRefresh,
  emptyIcon,
  emptyMessage,
}: ReportListProps<T>) {
  if (isLoading && !data) {
    return <StatusPlaceholder type="loading" />;
  }

  if (!data && (isError || !isOnline)) {
    return (
      <StatusPlaceholder
        type={isOnline ? "error" : "offline"}
        title={isOnline ? "Failed to fetch reports" : "You're offline"}
        description={
          isOnline
            ? "Please try again later."
            : "Check your internet connection and try again."
        }
        actionLabel="Retry"
        onRefresh={onRefresh}
      />
    );
  }

  return (
    <View style={styles.flex}>
      <FlashList
        data={data}
        keyExtractor={keyExtractor}
        renderScrollComponent={ScrollView}
        renderItem={renderItem}
        refreshing={refreshing}
        onRefresh={onRefresh}
        scrollEventThrottle={16}
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={ItemSeparator}
        ListEmptyComponent={<EmptyState icon={emptyIcon} message={emptyMessage} />}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

export default function StudentReportsScreen() {
  const { isOnline } = useNetworkStatus();

  const queryClient = useQueryClient();
  const theme = useTheme();
  const showSnackbar = useShowSnackbar();

  const [selectedStatus, setSelectedStatus] = useState<StatusFilter>("all");
  const [selectedType, setSelectedType] = useState<TypeFilter>("all");

  const reportsQuery = useQuery({
    queryKey: ["reports"],
    queryFn: api.getReports,
  });

  const { data: summary } = useQuery({
    queryKey: ["reports", "summary"],
    queryFn: api.getReportSummary,
  });

  const assignmentsQuery = useQuery({
    queryKey: ["reports", "assignments"],
    queryFn: api.getReportAssignments,
    select: selectPending,
  });

  const { refreshing, refresh } = useRefresh({
    onRefresh: async () => {
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
    },
  });

  const error = reportsQuery.error ?? assignmentsQuery.error;

  useEffect(() => {
    if (error) {
      showSnackbar(getApiErrorMessage(error), "error");
    }
  }, [error, showSnackbar]);

  const reports = reportsQuery.data;

  const filteredReports = useMemo(
    () =>
      reports?.filter(
        (report) =>
          (selectedStatus === "all" || report.status === selectedStatus) &&
          (selectedType === "all" || report.type === selectedType),
      ),
    [reports, selectedStatus, selectedType],
  );

  const renderAssignmentItem: ListRenderItem<ReportAssignment> = useCallback(
    ({ item }) => (
      <Card
        onPress={() =>
          router.navigate({
            pathname: "/reports/new",
            params: { assignment: JSON.stringify(item) },
          })
        }
      >
        <Card.Content style={styles.cardContent}>
          <Text variant="titleMedium">{item.title}</Text>

          <View style={styles.chipRow}>
            <ReportTypeChip type={item.type} />

            <Chip text="Pending" tone="warning" size="small" />
          </View>

          <View style={styles.row}>
            <Icon
              source="calendar-clock"
              size={ICON_SIZES.sm}
              color={theme.colors.onSurfaceVariant}
            />

            <Text variant="bodyMedium" style={{ color: theme.colors.onSurfaceVariant }}>
              {item.dueAt ? `Due ${formatDate(item.dueAt)}` : "No due date"}
            </Text>
          </View>

          {item.dueAt && (
            <Text variant="bodySmall" style={{ color: theme.colors.onSurfaceVariant }}>
              {item.allowLateSubmission
                ? "Late submissions are accepted."
                : "Late submissions are not accepted."}
            </Text>
          )}
        </Card.Content>
      </Card>
    ),
    [theme.colors.onSurfaceVariant],
  );

  const renderReportItem: ListRenderItem<Report> = useCallback(
    ({ item }) => (
      <Card
        onPress={() =>
          router.navigate({
            pathname: "/reports/[id]",
            params: { id: item.id, report: JSON.stringify(item) },
          })
        }
      >
        <Card.Content style={styles.cardContent}>
          <Text variant="titleMedium">
            {item.assignment?.title ?? `${capitalize(item.type)} Report`}
          </Text>

          <View style={styles.chipRow}>
            <ReportTypeChip type={item.type} />

            <Chip
              text={capitalize(item.status)}
              tone={STATUS_TONES[item.status]}
              size="small"
            />

            {item.isLate && <Chip text="Late" size="small" tone="warning" />}
          </View>

          <View style={styles.metaRow}>
            <DateSlot label="Submitted" date={item.submittedAt} />
            <DateSlot label="Due" date={item.deadline} />

            <View style={styles.row}>
              <Icon
                source="paperclip"
                size={ICON_SIZES.sm}
                color={theme.colors.onSurfaceVariant}
              />

              <Text
                variant="labelMedium"
                style={{ color: theme.colors.onSurfaceVariant }}
              >
                {item.documents.length}
              </Text>
            </View>
          </View>
        </Card.Content>
      </Card>
    ),
    [theme.colors.onSurfaceVariant],
  );

  const reportListProps = {
    renderItem: renderReportItem,
    isLoading: reportsQuery.isLoading,
    isError: reportsQuery.isError,
    isOnline,
    refreshing,
    onRefresh: refresh,
    emptyIcon: "file-document-outline",
  };

  return (
    <SafeView>
      <Appbar.Header elevated statusBarHeight={0}>
        <Appbar.Action icon="file-document" />
        <Appbar.Content title="Reports" />
        <RefreshButton refreshing={refreshing} onPress={refresh} rightInset />
      </Appbar.Header>

      <AppView bottomInset>
        <View style={styles.content}>
          {!isOnline && (reports || assignmentsQuery.data) && (
            <View>
              <StatusPlaceholder
                type="offline"
                title="You're offline"
                description="Showing your previously loaded reports."
                compact
              />
            </View>
          )}

          <View style={styles.statRow}>
            <StatCard
              icon="file-document-multiple-outline"
              color={theme.colors.primary}
              label="Total"
              value={summary?.total ?? 0}
            />

            <StatCard
              icon="check-circle-outline"
              color={theme.colors.success}
              label="Approved"
              value={summary?.approved ?? 0}
            />

            <StatCard
              icon="clock-time-seven-outline"
              color={theme.colors.warning}
              label="Pending"
              value={summary?.pending ?? 0}
            />

            <StatCard
              icon="alert-circle-outline"
              color={theme.colors.error}
              label="Rejected"
              value={summary?.rejected ?? 0}
            />
          </View>

          <View style={styles.flex}>
            <Tabs>
              <Tabs.Screen label="To Do">
                <ReportList
                  data={assignmentsQuery.data}
                  renderItem={renderAssignmentItem}
                  isLoading={assignmentsQuery.isLoading}
                  isError={assignmentsQuery.isError}
                  isOnline={isOnline}
                  refreshing={refreshing}
                  onRefresh={refresh}
                  emptyIcon="check-circle-outline"
                  emptyMessage="No reports to submit."
                />
              </Tabs.Screen>

              <Tabs.Screen label="Submitted">
                <ReportList
                  {...reportListProps}
                  data={reports}
                  emptyMessage="You haven't submitted any reports yet."
                />
              </Tabs.Screen>

              <Tabs.Screen label="Types">
                <View style={styles.flex}>
                  <View style={styles.filterBar}>
                    <Dropdown
                      icon="file-document-multiple-outline"
                      value={selectedType}
                      options={TYPE_OPTIONS}
                      onChange={setSelectedType}
                    />

                    <Dropdown
                      icon="information-outline"
                      value={selectedStatus}
                      options={STATUS_OPTIONS}
                      onChange={setSelectedStatus}
                    />
                  </View>

                  <ReportList
                    {...reportListProps}
                    data={filteredReports}
                    emptyMessage="No reports match these filters."
                  />
                </View>
              </Tabs.Screen>
            </Tabs>
          </View>
        </View>
      </AppView>
    </SafeView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minHeight: 0,
  },
  content: {
    flex: 1,
    minHeight: 0,
    gap: 12,
  },
  statRow: {
    flexDirection: "row",
    gap: 8,
  },
  statCard: {
    flex: 1,
    gap: 2,
    padding: 10,
    borderRadius: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  filterBar: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    gap: 8,
    paddingTop: 12,
  },
  listContent: {
    paddingVertical: 12,
    paddingHorizontal: 2,
  },
  separator: {
    height: 8,
  },
  cardContent: {
    gap: 8,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
  },
  emptyState: {
    alignItems: "center",
    gap: 8,
    padding: 32,
  },
});

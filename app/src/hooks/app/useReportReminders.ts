import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

import { api } from "@/api";
import {
  cancelReportReminders,
  scheduleReportReminder,
} from "@/services/reportReminder.service";

export function useReportReminders(enabled: boolean) {
  const reportsQuery = useQuery({
    queryKey: ["reports"],
    queryFn: api.getReports,
    enabled,
  });

  const assignmentsQuery = useQuery({
    queryKey: ["reports", "assignments"],
    queryFn: api.getReportAssignments,
    enabled,
  });

  useEffect(() => {
    if (!enabled || !reportsQuery.data) return;

    for (const report of reportsQuery.data) {
      if (report.assignment?.id) {
        void cancelReportReminders(report.assignment.id).catch((error) => {
          console.error("Failed to cancel report reminders.", error);
        });
      }
    }
  }, [enabled, reportsQuery.data]);

  useEffect(() => {
    if (!enabled || !assignmentsQuery.data) return;

    for (const assignment of assignmentsQuery.data) {
      if (assignment.submitted || !assignment.dueAt) continue;

      void scheduleReportReminder(
        assignment.id,
        assignment.title,
        assignment.dueAt,
      ).catch((error) => {
        console.error("Failed to schedule report reminder.", error);
      });
    }
  }, [enabled, assignmentsQuery.data]);
}

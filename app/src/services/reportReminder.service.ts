import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { withResolvedDate } from "@/utils/date.utils";

const isNative = Platform.OS === "android" || Platform.OS === "ios";

const getValidDeadline = (deadline: Date | string) => {
  try {
    return withResolvedDate(deadline, (resolved) => resolved);
  } catch (error) {
    console.warn("Skipping report reminder with invalid due date.", {
      deadline,
      error,
    });

    return null;
  }
};

async function ensureNotificationPermissions(): Promise<boolean> {
  if (!isNative) return false;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "Default",
      importance: Notifications.AndroidImportance.HIGH,
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();

  if (existingStatus === "granted") {
    return true;
  }

  const { status } = await Notifications.requestPermissionsAsync();

  return status === "granted";
}

export async function cancelReportReminders(reportId: number) {
  if (!isNative) return;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();

  for (const notification of scheduled) {
    const data = notification.content.data;

    if (data?.type === "report_deadline" && data?.reportId === reportId) {
      await Notifications.cancelScheduledNotificationAsync(
        notification.identifier,
      );
    }
  }
}

export async function scheduleReportReminder(
  reportId: number,
  title: string,
  deadline: Date | string,
) {
  if (!isNative) return;

  const resolvedDeadline = getValidDeadline(deadline);
  if (!resolvedDeadline) return;

  const hasPermission = await ensureNotificationPermissions();

  if (!hasPermission) return;

  await cancelReportReminders(reportId);

  const reminders = [
    { days: 3, type: "upcoming" },
    { days: 1, type: "tomorrow" },
    { days: 0, type: "today" },
  ];

  for (const reminder of reminders) {
    const triggerDate = new Date(resolvedDeadline);

    triggerDate.setDate(
      triggerDate.getDate() - reminder.days,
    );

    if (triggerDate <= new Date()) continue;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Report Deadline",
        body: `${title} is ${
          reminder.days === 0
            ? "due today"
            : `due in ${reminder.days} days`
        }.`,
        data: {
          type: "report_deadline",
          reportId,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
      },
    });
  }
}

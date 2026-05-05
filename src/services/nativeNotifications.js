import { LocalNotifications } from "@capacitor/local-notifications";

const REMINDER_CHANNEL_ID = "care-reminders";
const REMINDER_GROUP = "care-reminders";
const NATIVE_NOTIFICATION_BATCH_LIMIT = 120;

function hashString(value) {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(index);
    hash |= 0;
  }

  return Math.abs(hash);
}

export function createNotificationBaseId(occurrenceId) {
  return (hashString(occurrenceId) % 1_000_000) + 10_000;
}

export function buildNotificationIdsForItem(item) {
  const baseId = createNotificationBaseId(item.id);
  return Array.from({ length: NATIVE_NOTIFICATION_BATCH_LIMIT }, (_, index) =>
    baseId * 1000 + index
  );
}

export async function ensureReminderChannel() {
  await LocalNotifications.createChannel({
    id: REMINDER_CHANNEL_ID,
    name: "Medication and feed reminders",
    description: "Persistent care reminders for BabyMedTrack",
    importance: 5,
    visibility: 1,
    vibration: true,
    lights: true,
    lightColor: "#F8C4BD"
  }).catch(() => {
    // Channel creation is idempotent on Android; ignore if it already exists.
  });
}

function createReminderBody(item) {
  return `${item.dose} • ${item.instructions} • Scheduled ${item.time}. Open BabyMedTrack and mark Given or Skipped to stop reminders.`;
}

export function buildNativeReminderNotifications({
  items,
  reminderSettings,
  now
}) {
  const notifications = [];
  const notifyBeforeMinutes = Math.max(
    0,
    Number(reminderSettings.notifyBeforeMinutes ?? 0)
  );
  const repeatMinutes = Math.max(1, Number(reminderSettings.repeatMinutes ?? 1));

  items.forEach((item) => {
    const notificationIds = buildNotificationIdsForItem(item);
    const reminderStart = new Date(
      item.scheduledAt.getTime() - notifyBeforeMinutes * 60 * 1000
    );

    // Native Android reminders are scheduled as a series of exact alarms.
    // This lets them keep firing even if the app is not open, and they can all
    // be canceled immediately once the caregiver checks the item off.
    for (let attempt = 0; attempt < NATIVE_NOTIFICATION_BATCH_LIMIT; attempt += 1) {
      const scheduledAt = new Date(
        reminderStart.getTime() + attempt * repeatMinutes * 60 * 1000
      );

      if (scheduledAt <= now) {
        continue;
      }

      notifications.push({
        id: notificationIds[attempt],
        title: `Reminder: ${item.name}`,
        body: createReminderBody(item),
        largeBody: createReminderBody(item),
        summaryText: "Mark the item as Given or Skipped to stop reminders.",
        group: REMINDER_GROUP,
        channelId: REMINDER_CHANNEL_ID,
        ongoing: true,
        autoCancel: false,
        schedule: {
          at: scheduledAt,
          allowWhileIdle: true
        },
        extra: {
          occurrenceId: item.id,
          route: "/",
          itemName: item.name,
          itemType: item.itemType
        }
      });
    }
  });

  return notifications;
}

export async function cancelNotificationsByIds(notificationIds) {
  if (!notificationIds.length) {
    return;
  }

  await LocalNotifications.cancel({
    notifications: notificationIds.map((id) => ({ id }))
  });
}

export async function clearDeliveredNotificationsForOccurrence(occurrenceId) {
  const delivered = await LocalNotifications.getDeliveredNotifications();
  const matchingNotifications = delivered.notifications.filter(
    (notification) => notification.data?.occurrenceId === occurrenceId
  );

  if (!matchingNotifications.length) {
    return;
  }

  await LocalNotifications.removeDeliveredNotifications({
    notifications: matchingNotifications
  });
}

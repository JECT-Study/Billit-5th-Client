import {
  notificationSettingsSchema,
  type NotificationSettings,
} from '@/features/settings/notificationSettingsSchema';
import { apiClient } from '@/lib/api';

const NOTIFICATION_SETTINGS_PATH = '/api/v1/me/notification-settings';

export async function getNotificationSettings() {
  const response = await apiClient.get<{ data: unknown }>(
    NOTIFICATION_SETTINGS_PATH,
  );
  return notificationSettingsSchema.parse(response.data.data);
}

export async function updateNotificationSettings(
  changes: Partial<NotificationSettings>,
) {
  const response = await apiClient.patch<{ data: unknown }>(
    NOTIFICATION_SETTINGS_PATH,
    changes,
  );
  return notificationSettingsSchema.parse(response.data.data);
}

import {
  notificationListResponseSchema,
  unreadNotificationCountSchema,
} from '@/features/notification/notificationSchema';
import { apiClient } from '@/lib/api';

const NOTIFICATIONS_PATH = '/api/v1/me/notifications';

type NotificationsParams = {
  page?: number;
  size?: number;
};

export async function getNotifications({
  page = 0,
  size = 20,
}: NotificationsParams = {}) {
  const response = await apiClient.get<unknown>(NOTIFICATIONS_PATH, {
    params: { page, size },
  });
  return notificationListResponseSchema.parse(response.data);
}

export async function getUnreadNotificationCount() {
  const response = await apiClient.get<{ data: unknown }>(
    `${NOTIFICATIONS_PATH}/unread-count`,
  );
  return unreadNotificationCountSchema.parse(response.data.data).unreadCount;
}

export async function readNotification(notificationId: string) {
  await apiClient.post(
    `${NOTIFICATIONS_PATH}/${encodeURIComponent(notificationId)}/read`,
  );
}

export async function readAllNotifications() {
  await apiClient.post(`${NOTIFICATIONS_PATH}/read`);
}

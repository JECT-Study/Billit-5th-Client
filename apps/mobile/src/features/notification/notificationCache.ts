import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import { notificationKeys } from '@/features/notification/notificationKeys';
import type {
  Notification,
  NotificationListResponse,
} from '@/features/notification/notificationSchema';

export type NotificationListData = InfiniteData<
  NotificationListResponse,
  number
>;

// 목록을 보는 동안 새 알림이 오면 페이지가 밀려 같은 알림이 두 페이지에 걸쳐 온다.
export function collectNotifications(
  data: NotificationListData,
): Notification[] {
  const notifications = new Map<string, Notification>();
  for (const page of data.pages) {
    for (const notification of page.data) {
      if (!notifications.has(notification.notificationId))
        notifications.set(notification.notificationId, notification);
    }
  }
  return [...notifications.values()];
}

function updateNotifications(
  data: NotificationListData,
  update: (notification: Notification) => Notification,
): NotificationListData {
  return {
    ...data,
    pages: data.pages.map((page) => ({ ...page, data: page.data.map(update) })),
  };
}

export function setNotificationRead(
  data: NotificationListData,
  notificationId: string,
  isRead: boolean,
) {
  return updateNotifications(data, (notification) =>
    notification.notificationId === notificationId
      ? { ...notification, isRead }
      : notification,
  );
}

export function setAllNotificationsRead(data: NotificationListData) {
  return updateNotifications(data, (notification) => ({
    ...notification,
    isRead: true,
  }));
}

export function hasUnreadNotification(
  data: NotificationListData,
  notificationId: string,
) {
  return data.pages.some((page) =>
    page.data.some(
      (notification) =>
        notification.notificationId === notificationId && !notification.isRead,
    ),
  );
}

// 다른 읽음 요청이 남아 있을 때 새로 받으면 먼저 반영한 읽음이 풀려 보이므로 마지막 요청만 새로 받는다.
export function invalidateNotificationsAfterRead(queryClient: QueryClient) {
  if (queryClient.isMutating({ mutationKey: notificationKeys.read() }) > 1)
    return;
  void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
}

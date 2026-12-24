import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  hasUnreadNotification,
  invalidateNotificationsAfterRead,
  setNotificationRead,
  type NotificationListData,
} from '@/features/notification/notificationCache';
import { notificationKeys } from '@/features/notification/notificationKeys';
import type { Notification } from '@/features/notification/notificationSchema';
import { readNotification } from '@/features/notification/services/notificationApi';
import { parseApiError } from '@/lib/apiError';

export function useReadNotificationMutation() {
  const queryClient = useQueryClient();

  function applyRead(notificationId: string, isRead: boolean) {
    queryClient.setQueryData<NotificationListData>(
      notificationKeys.list(),
      (data) => data && setNotificationRead(data, notificationId, isRead),
    );
    queryClient.setQueryData<number>(notificationKeys.unreadCount(), (count) =>
      count === undefined ? count : Math.max(0, count + (isRead ? -1 : 1)),
    );
  }

  const mutation = useMutation({
    mutationKey: notificationKeys.read(),
    mutationFn: readNotification,
    onMutate: async (notificationId: string) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.all });
      const list = queryClient.getQueryData<NotificationListData>(
        notificationKeys.list(),
      );
      const isApplied =
        list !== undefined && hasUnreadNotification(list, notificationId);
      if (isApplied) applyRead(notificationId, true);
      return { isApplied };
    },
    onError: (error, notificationId, context) => {
      // 30일이 지나 사라진 알림이라 되돌리지 않고 새로 받은 목록에서 빠지게 둔다.
      if (parseApiError(error)?.status === 404) return;
      // 그사이 누른 다른 알림의 읽음은 남기도록 이 알림만 되돌린다.
      if (context?.isApplied) applyRead(notificationId, false);
    },
    onSettled: () => invalidateNotificationsAfterRead(queryClient),
  });

  function read({
    notificationId,
    isRead,
  }: Pick<Notification, 'notificationId' | 'isRead'>) {
    if (!isRead) mutation.mutate(notificationId);
  }

  return { read };
}

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  invalidateNotificationsAfterRead,
  setAllNotificationsRead,
  type NotificationListData,
} from '@/features/notification/notificationCache';
import { notificationKeys } from '@/features/notification/notificationKeys';
import { readAllNotifications } from '@/features/notification/services/notificationApi';

export function useReadAllNotificationsMutation() {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: notificationKeys.read(),
    mutationFn: readAllNotifications,
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.all });
      const list = queryClient.getQueryData<NotificationListData>(
        notificationKeys.list(),
      );
      const unreadCount = queryClient.getQueryData<number>(
        notificationKeys.unreadCount(),
      );
      if (list)
        queryClient.setQueryData(
          notificationKeys.list(),
          setAllNotificationsRead(list),
        );
      if (unreadCount !== undefined)
        queryClient.setQueryData(notificationKeys.unreadCount(), 0);
      return { list, unreadCount };
    },
    onError: (_error, _variables, context) => {
      queryClient.setQueryData(notificationKeys.list(), context?.list);
      queryClient.setQueryData(
        notificationKeys.unreadCount(),
        context?.unreadCount,
      );
    },
    onSettled: () => invalidateNotificationsAfterRead(queryClient),
  });

  function readAll() {
    if (queryClient.getQueryData(notificationKeys.unreadCount()) === 0) return;
    if (!mutation.isPending) mutation.mutate();
  }

  return { readAll };
}

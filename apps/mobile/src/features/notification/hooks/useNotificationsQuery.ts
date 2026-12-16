import { useInfiniteQuery } from '@tanstack/react-query';

import { collectNotifications } from '@/features/notification/notificationCache';
import { notificationKeys } from '@/features/notification/notificationKeys';
import { getNotifications } from '@/features/notification/services/notificationApi';

const NOTIFICATION_PAGE_SIZE = 20;

export function useNotificationsQuery() {
  return useInfiniteQuery({
    queryKey: notificationKeys.list(),
    queryFn: ({ pageParam }) =>
      getNotifications({ page: pageParam, size: NOTIFICATION_PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page.hasNext ? lastPage.page.page + 1 : undefined,
    select: collectNotifications,
  });
}

import { useQuery } from '@tanstack/react-query';

import { notificationKeys } from '@/features/notification/notificationKeys';
import { getUnreadNotificationCount } from '@/features/notification/services/notificationApi';

export function useUnreadNotificationCountQuery() {
  return useQuery({
    queryKey: notificationKeys.unreadCount(),
    queryFn: getUnreadNotificationCount,
  });
}

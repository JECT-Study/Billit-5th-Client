import { router } from 'expo-router';

import { useUnreadNotificationCountQuery } from '@/features/notification/hooks/useUnreadNotificationCountQuery';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { LogoHeader } from '@/shared/ui/LogoHeader';

export function NotificationLogoHeader() {
  const unreadCountQuery = useUnreadNotificationCountQuery();
  useRefetchOnScreenFocus(unreadCountQuery.refetch);

  // push와 달리 연속으로 눌러도 알림함이 두 번 쌓이지 않는다.
  function handlePressNotification() {
    router.navigate('/notifications');
  }

  return (
    <LogoHeader
      unreadCount={unreadCountQuery.data}
      onPressNotification={handlePressNotification}
    />
  );
}

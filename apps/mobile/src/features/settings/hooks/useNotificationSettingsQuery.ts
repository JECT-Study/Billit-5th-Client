import { useQuery } from '@tanstack/react-query';

import { meKeys } from '@/features/settings/meKeys';
import { getNotificationSettings } from '@/features/settings/services/notificationSettingsApi';

export function useNotificationSettingsQuery() {
  return useQuery({
    queryKey: meKeys.notificationSettings(),
    queryFn: getNotificationSettings,
  });
}

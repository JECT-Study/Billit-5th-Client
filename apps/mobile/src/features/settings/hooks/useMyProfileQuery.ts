import { useQuery } from '@tanstack/react-query';

import { meKeys } from '@/features/settings/meKeys';
import { getMe } from '@/features/settings/services/meApi';

export function useMyProfileQuery() {
  return useQuery({
    queryKey: meKeys.profile(),
    queryFn: getMe,
  });
}

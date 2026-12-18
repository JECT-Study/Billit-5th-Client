import { useQuery } from '@tanstack/react-query';

import { meKeys } from '@/features/settings/meKeys';
import { getOptionalConsents } from '@/features/settings/services/optionalConsentsApi';

export function useOptionalConsentsQuery() {
  return useQuery({
    queryKey: meKeys.optionalConsents(),
    queryFn: getOptionalConsents,
  });
}

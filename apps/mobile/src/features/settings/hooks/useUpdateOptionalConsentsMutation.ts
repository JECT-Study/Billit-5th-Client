import { useMutation, useQueryClient } from '@tanstack/react-query';

import { meKeys } from '@/features/settings/meKeys';
import { changeOptionalConsents } from '@/features/settings/services/telemetryConsent';

export function useUpdateOptionalConsentsMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    // 응답 순서가 바뀌어 이전 값이 남지 않도록 순서대로 보낸다.
    scope: { id: meKeys.optionalConsents().join('/') },
    mutationFn: changeOptionalConsents,
    onSuccess: (consents) => {
      queryClient.setQueryData(meKeys.optionalConsents(), consents);
    },
  });
}

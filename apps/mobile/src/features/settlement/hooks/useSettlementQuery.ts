import { skipToken, useQuery } from '@tanstack/react-query';

import { settlementKeys } from '@/features/settlement/settlementKeys';
import { getSettlementDetail } from '@/features/settlement/services/settlementApi';
import { parseApiError } from '@/lib/apiError';

const MAX_RETRY_COUNT = 3;

function shouldRetrySettlementQuery(failureCount: number, error: unknown) {
  const status = parseApiError(error)?.status;
  if (status === 403 || status === 404) return false;
  return failureCount < MAX_RETRY_COUNT;
}

export function useSettlementQuery(
  tripId: string | undefined,
  settlementId: string | undefined,
) {
  return useQuery({
    queryKey: settlementKeys.detail(tripId ?? '', settlementId ?? ''),
    queryFn:
      tripId && settlementId
        ? () => getSettlementDetail(tripId, settlementId)
        : skipToken,
    retry: shouldRetrySettlementQuery,
  });
}

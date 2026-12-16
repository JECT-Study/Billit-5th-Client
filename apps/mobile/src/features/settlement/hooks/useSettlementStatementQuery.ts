import { skipToken, useQuery } from '@tanstack/react-query';

import { settlementKeys } from '@/features/settlement/settlementKeys';
import { getSettlementStatement } from '@/features/settlement/services/settlementApi';
import { parseApiError } from '@/lib/apiError';

const MAX_RETRY_COUNT = 3;

export function shouldRetryStatementQuery(
  failureCount: number,
  error: unknown,
) {
  const status = parseApiError(error)?.status;
  if (status === 403 || status === 404) return false;
  return failureCount < MAX_RETRY_COUNT;
}

export function useSettlementStatementQuery(
  tripId: string | undefined,
  settlementId: string | undefined,
  tripMemberId: string | undefined,
) {
  return useQuery({
    queryKey: settlementKeys.statement(
      tripId ?? '',
      settlementId ?? '',
      tripMemberId ?? '',
    ),
    queryFn:
      tripId && settlementId && tripMemberId
        ? () => getSettlementStatement(tripId, settlementId, tripMemberId)
        : skipToken,
    retry: shouldRetryStatementQuery,
  });
}

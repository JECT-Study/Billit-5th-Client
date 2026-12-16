import { useQuery } from '@tanstack/react-query';

import { shouldRetryStatementQuery } from '@/features/settlement/hooks/useSettlementStatementQuery';
import { getMySettlementStatement } from '@/features/settlement/services/settlementApi';
import { settlementKeys } from '@/features/settlement/settlementKeys';

export function useMySettlementStatementQuery(settlementId: string) {
  return useQuery({
    queryKey: settlementKeys.myStatement(settlementId),
    queryFn: () => getMySettlementStatement(settlementId),
    retry: shouldRetryStatementQuery,
  });
}

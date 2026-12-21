import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { mySettlementStatementsQueryOptions } from '@/features/settlement/hooks/useMySettlementStatementsQuery';

export function usePrefetchMySettlementStatements() {
  const queryClient = useQueryClient();

  return useCallback(
    (tripId: string) => {
      void queryClient.prefetchInfiniteQuery(
        mySettlementStatementsQueryOptions(tripId),
      );
    },
    [queryClient],
  );
}

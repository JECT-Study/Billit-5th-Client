import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';

import { settlementKeys } from '@/features/settlement/settlementKeys';
import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import { getMySettlementStatements } from '@/features/settlement/services/settlementApi';

const settlementPageSize = 20;

export function mySettlementStatementsQueryOptions(
  tripId: string,
  status?: SettlementStatus,
) {
  return infiniteQueryOptions({
    queryKey: settlementKeys.myList(tripId, status),
    queryFn: ({ pageParam }) =>
      getMySettlementStatements({
        tripId,
        status,
        page: pageParam,
        size: settlementPageSize,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page.hasNext ? lastPage.page.page + 1 : undefined,
  });
}

export function useMySettlementStatementsQuery(
  tripId: string,
  status?: SettlementStatus,
) {
  return useInfiniteQuery(mySettlementStatementsQueryOptions(tripId, status));
}

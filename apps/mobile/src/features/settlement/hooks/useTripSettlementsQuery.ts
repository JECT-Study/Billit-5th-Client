import { useInfiniteQuery } from '@tanstack/react-query';

import { settlementKeys } from '@/features/settlement/settlementKeys';
import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import { getTripSettlements } from '@/features/settlement/services/settlementApi';

const settlementPageSize = 20;

export function useTripSettlementsQuery(
  tripId: string,
  status?: SettlementStatus,
) {
  return useInfiniteQuery({
    queryKey: settlementKeys.list(tripId, status),
    queryFn: ({ pageParam }) =>
      getTripSettlements({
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

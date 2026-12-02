import { useInfiniteQuery } from '@tanstack/react-query';

import { getMySettlementStatements } from '@/features/settlement/services/settlementApi';
import { settlementKeys } from '@/features/settlement/settlementKeys';
import type { SettlementStatus } from '@/features/settlement/settlementStatementSchema';

const MY_SETTLEMENT_STATEMENTS_PAGE_SIZE = 20;

export function useMySettlementStatementsQuery(status?: SettlementStatus) {
  return useInfiniteQuery({
    queryKey: settlementKeys.myList(status),
    queryFn: ({ pageParam }) =>
      getMySettlementStatements({
        ...(status ? { status } : {}),
        page: pageParam,
        size: MY_SETTLEMENT_STATEMENTS_PAGE_SIZE,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page.hasNext ? lastPage.page.page + 1 : undefined,
  });
}

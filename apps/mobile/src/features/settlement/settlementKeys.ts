import type { SettlementStatus } from '@/features/settlement/settlementStatementSchema';

export const settlementKeys = {
  all: ['settlements'] as const,
  myLists: () => [...settlementKeys.all, 'my-list'] as const,
  myList: (status?: SettlementStatus) =>
    [...settlementKeys.myLists(), status ?? 'ALL'] as const,
};

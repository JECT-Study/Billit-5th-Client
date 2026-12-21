import { useQuery } from '@tanstack/react-query';

import { groupStatementsByTrip } from '@/features/settlement/list/settlementTripList';
import { settlementKeys } from '@/features/settlement/settlementKeys';
import type { StatementSummary } from '@/features/settlement/settlementSchema';
import { getMySettlementStatements } from '@/features/settlement/services/settlementApi';

const MY_SETTLEMENT_PAGE_SIZE = 100;

async function getAllMySettlementStatements() {
  const statements: StatementSummary[] = [];
  let page = 0;
  let hasNext = true;
  while (hasNext) {
    const response = await getMySettlementStatements({
      page,
      size: MY_SETTLEMENT_PAGE_SIZE,
    });
    statements.push(...response.data);
    hasNext = response.page.hasNext;
    page = response.page.page + 1;
  }
  return statements;
}

export function useMySettlementTripsQuery() {
  return useQuery({
    queryKey: settlementKeys.myTrips(),
    queryFn: getAllMySettlementStatements,
    select: groupStatementsByTrip,
  });
}

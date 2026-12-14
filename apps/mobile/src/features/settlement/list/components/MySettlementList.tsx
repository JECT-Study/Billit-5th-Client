import { router } from 'expo-router';

import { useMySettlementStatementsQuery } from '@/features/settlement/hooks/useMySettlementStatementsQuery';
import { SettlementDateGroupList } from '@/features/settlement/list/components/SettlementDateGroupList';
import type {
  SettlementStatus,
  StatementSummary,
} from '@/features/settlement/settlementSchema';

type MySettlementListProps = {
  tripId: string;
  status: SettlementStatus | undefined;
  emptyMessage: string;
  scrollEndCount: number;
};

export function MySettlementList({
  tripId,
  status,
  emptyMessage,
  scrollEndCount,
}: MySettlementListProps) {
  const query = useMySettlementStatementsQuery(tripId, status);

  function handlePressSettlement(settlement: StatementSummary) {
    router.push({
      pathname:
        '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]',
      params: {
        tripId: settlement.tripId,
        settlementId: settlement.settlementId,
        tripMemberId: settlement.tripMemberId,
      },
    });
  }

  return (
    <SettlementDateGroupList
      query={query}
      onPressSettlement={handlePressSettlement}
      emptyMessage={emptyMessage}
      scrollEndCount={scrollEndCount}
    />
  );
}

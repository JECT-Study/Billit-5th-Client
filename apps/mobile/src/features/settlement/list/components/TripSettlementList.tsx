import { router } from 'expo-router';

import { useTripSettlementsQuery } from '@/features/settlement/hooks/useTripSettlementsQuery';
import { SettlementDateGroupList } from '@/features/settlement/list/components/SettlementDateGroupList';
import type {
  SettlementStatus,
  SettlementSummary,
} from '@/features/settlement/settlementSchema';

type TripSettlementListProps = {
  tripId: string;
  status: SettlementStatus | undefined;
  emptyMessage: string;
  scrollEndCount: number;
};

export function TripSettlementList({
  tripId,
  status,
  emptyMessage,
  scrollEndCount,
}: TripSettlementListProps) {
  const query = useTripSettlementsQuery(tripId, status);

  function handlePressSettlement(settlement: SettlementSummary) {
    router.push({
      pathname: '/trips/[tripId]/settlements/[settlementId]',
      params: { tripId, settlementId: settlement.settlementId },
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

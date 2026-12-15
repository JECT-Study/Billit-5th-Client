import { router } from 'expo-router';

import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { useSettlementStatementQuery } from '@/features/settlement/hooks/useSettlementStatementQuery';
import { SettlementStatementView } from '@/features/settlement/statement/components/SettlementStatementView';
import { findMyTripMemberId } from '@/features/settlement/statement/settlementStatement';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';

type SettlementStatementScreenProps = {
  tripId: string;
  settlementId: string;
  tripMemberId: string;
};

export function SettlementStatementScreen({
  tripId,
  settlementId,
  tripMemberId,
}: SettlementStatementScreenProps) {
  const statementQuery = useSettlementStatementQuery(
    tripId,
    settlementId,
    tripMemberId,
  );
  const tripQuery = useTripQuery(tripId);
  const currentMemberId = useCurrentMemberId(tripQuery.data);
  const myTripMemberId = tripQuery.data
    ? findMyTripMemberId(tripQuery.data.participants, currentMemberId)
    : null;

  function handleRefresh() {
    return Promise.all([statementQuery.refetch(), tripQuery.refetch()]);
  }

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
  }

  function handlePressExpenses() {
    router.push({
      pathname:
        '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]/expenses',
      params: { tripId, settlementId, tripMemberId },
    });
  }

  return (
    <SettlementStatementView
      statementQuery={statementQuery}
      tripId={tripId}
      settlementId={settlementId}
      myTripMemberId={myTripMemberId}
      onRefresh={handleRefresh}
      onPressBack={handlePressBack}
      onPressExpenses={handlePressExpenses}
    />
  );
}

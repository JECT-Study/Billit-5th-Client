import { router, useLocalSearchParams } from 'expo-router';
import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { SettlementCompleteScreen } from '@/features/settlement/components/SettlementCompleteScreen';
import { findMyTripMemberId } from '@/features/settlement/statement/settlementStatement';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
export default function SettlementCompleteRoute() {
  const { tripId, settlementId } = useLocalSearchParams<{
    tripId: string;
    settlementId?: string;
  }>();
  const tripQuery = useTripQuery(tripId);
  const currentMemberId = useCurrentMemberId(tripQuery.data);
  function handleGoToTrip() {
    router.dismissTo({ pathname: '/trips/[tripId]', params: { tripId } });
  }
  // 정산서에서 뒤로 가도 정산 발행 흐름으로 돌아가지 않도록 발행 흐름을 정산서로 바꿔 끼운다.
  function handleGoToStatement() {
    if (!settlementId) {
      handleGoToTrip();
      return;
    }
    const tripMemberId = tripQuery.data
      ? findMyTripMemberId(tripQuery.data.participants, currentMemberId)
      : null;
    if (tripMemberId) {
      router.replace({
        pathname:
          '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]',
        params: { tripId, settlementId, tripMemberId },
      });
      return;
    }
    router.replace({
      pathname: '/trips/[tripId]/settlements/[settlementId]',
      params: { tripId, settlementId },
    });
  }
  return (
    <SettlementCompleteScreen
      onPressStatement={handleGoToStatement}
      onPressTrip={handleGoToTrip}
    />
  );
}

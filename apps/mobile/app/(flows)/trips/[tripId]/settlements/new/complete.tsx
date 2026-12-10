import { router, useLocalSearchParams } from 'expo-router';
import { SettlementCompleteScreen } from '@/features/settlement/components/SettlementCompleteScreen';
export default function SettlementCompleteRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  function handleGoToTrip() {
    router.dismissTo({ pathname: '/trips/[tripId]', params: { tripId } });
  }
  return (
    <SettlementCompleteScreen
      onPressStatement={() => {}}
      onPressTrip={handleGoToTrip}
    />
  );
}

import { useLocalSearchParams } from 'expo-router';

import { TripSettlementListScreen } from '@/features/settlement';

export default function TripSettlementListRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  return <TripSettlementListScreen tripId={tripId} />;
}

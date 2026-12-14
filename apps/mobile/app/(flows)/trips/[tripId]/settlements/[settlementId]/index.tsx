import { useLocalSearchParams } from 'expo-router';

import { SettlementDetailScreen } from '@/features/settlement';

export default function SettlementDetailRoute() {
  const { tripId, settlementId } = useLocalSearchParams<{
    tripId: string;
    settlementId: string;
  }>();
  return <SettlementDetailScreen tripId={tripId} settlementId={settlementId} />;
}

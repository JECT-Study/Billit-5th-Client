import { useLocalSearchParams } from 'expo-router';

import { SettlementExpenseListScreen } from '@/features/settlement';

export default function SettlementExpenseListRoute() {
  const { tripId, settlementId, tripMemberId } = useLocalSearchParams<{
    tripId: string;
    settlementId: string;
    tripMemberId: string;
  }>();
  return (
    <SettlementExpenseListScreen
      tripId={tripId}
      settlementId={settlementId}
      tripMemberId={tripMemberId}
    />
  );
}

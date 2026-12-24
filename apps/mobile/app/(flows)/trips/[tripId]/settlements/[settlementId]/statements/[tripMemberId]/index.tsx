import { useLocalSearchParams } from 'expo-router';

import { SettlementStatementScreen } from '@/features/settlement';

export default function SettlementStatementRoute() {
  const { tripId, settlementId, tripMemberId } = useLocalSearchParams<{
    tripId: string;
    settlementId: string;
    tripMemberId: string;
  }>();
  return (
    <SettlementStatementScreen
      tripId={tripId}
      settlementId={settlementId}
      tripMemberId={tripMemberId}
    />
  );
}

import { useLocalSearchParams } from 'expo-router';

import { SettlementSelectionScreen } from '@/features/settlement/screens/SettlementSelectionScreen';

export default function SettlementSelectionRoute() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  return <SettlementSelectionScreen tripId={tripId} />;
}

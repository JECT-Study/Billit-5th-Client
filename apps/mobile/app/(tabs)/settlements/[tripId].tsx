import { useLocalSearchParams } from 'expo-router';

import { MySettlementListScreen } from '@/features/settlement';

export default function MySettlementListRoute() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  return <MySettlementListScreen tripId={tripId} />;
}

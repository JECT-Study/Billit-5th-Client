import { useLocalSearchParams } from 'expo-router';
import { SettlementFlowLayout } from '@/features/settlement/flow/SettlementFlowLayout';
export default function SettlementLayout() {
  const { tripId } = useLocalSearchParams<{ tripId?: string }>();
  return <SettlementFlowLayout tripId={tripId} />;
}

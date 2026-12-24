import { useLocalSearchParams } from 'expo-router';

import { MySettlementStatementScreen } from '@/features/settlement';

export default function MySettlementStatementRoute() {
  const { settlementId } = useLocalSearchParams<{ settlementId: string }>();
  return <MySettlementStatementScreen settlementId={settlementId} />;
}

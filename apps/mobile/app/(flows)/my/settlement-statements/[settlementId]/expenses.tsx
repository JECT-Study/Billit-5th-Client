import { useLocalSearchParams } from 'expo-router';

import { MySettlementExpenseListScreen } from '@/features/settlement';

export default function MySettlementExpenseListRoute() {
  const { settlementId } = useLocalSearchParams<{ settlementId: string }>();
  return <MySettlementExpenseListScreen settlementId={settlementId} />;
}

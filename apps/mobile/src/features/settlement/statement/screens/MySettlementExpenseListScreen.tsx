import { router } from 'expo-router';

import { useMySettlementStatementQuery } from '@/features/settlement/hooks/useMySettlementStatementQuery';
import { SettlementExpenseListView } from '@/features/settlement/statement/components/SettlementExpenseListView';

type MySettlementExpenseListScreenProps = {
  settlementId: string;
};

export function MySettlementExpenseListScreen({
  settlementId,
}: MySettlementExpenseListScreenProps) {
  const statementQuery = useMySettlementStatementQuery(settlementId);

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else
      router.replace({
        pathname: '/my/settlement-statements/[settlementId]',
        params: { settlementId },
      });
  }

  function handleCloseFallback() {
    router.replace('/settlements');
  }

  return (
    <SettlementExpenseListView
      statementQuery={statementQuery}
      onPressBack={handlePressBack}
      onCloseFallback={handleCloseFallback}
    />
  );
}

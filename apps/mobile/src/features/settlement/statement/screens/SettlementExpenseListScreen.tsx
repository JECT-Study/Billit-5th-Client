import { router } from 'expo-router';

import { useSettlementStatementQuery } from '@/features/settlement/hooks/useSettlementStatementQuery';
import { SettlementExpenseListView } from '@/features/settlement/statement/components/SettlementExpenseListView';

type SettlementExpenseListScreenProps = {
  tripId: string;
  settlementId: string;
  tripMemberId: string;
};

export function SettlementExpenseListScreen({
  tripId,
  settlementId,
  tripMemberId,
}: SettlementExpenseListScreenProps) {
  const statementQuery = useSettlementStatementQuery(
    tripId,
    settlementId,
    tripMemberId,
  );

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else
      router.replace({
        pathname:
          '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]',
        params: { tripId, settlementId, tripMemberId },
      });
  }

  function handleCloseFallback() {
    router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
  }

  return (
    <SettlementExpenseListView
      statementQuery={statementQuery}
      onPressBack={handlePressBack}
      onCloseFallback={handleCloseFallback}
    />
  );
}

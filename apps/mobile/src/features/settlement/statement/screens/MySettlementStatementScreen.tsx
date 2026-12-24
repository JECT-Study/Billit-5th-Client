import { router } from 'expo-router';

import { useMySettlementStatementQuery } from '@/features/settlement/hooks/useMySettlementStatementQuery';
import { SettlementStatementView } from '@/features/settlement/statement/components/SettlementStatementView';
import { useStatementViewTracking } from '@/features/settlement/statement/hooks/useStatementViewTracking';

type MySettlementStatementScreenProps = {
  settlementId: string;
};

// 나간 여행에서도 열려야 하므로 여행 상세를 조회하지 않는다.
export function MySettlementStatementScreen({
  settlementId,
}: MySettlementStatementScreenProps) {
  const statementQuery = useMySettlementStatementQuery(settlementId);
  const statement = statementQuery.data;
  useStatementViewTracking(statement);

  function handleRefresh() {
    return statementQuery.refetch();
  }

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/settlements');
  }

  function handlePressExpenses() {
    router.push({
      pathname: '/my/settlement-statements/[settlementId]/expenses',
      params: { settlementId },
    });
  }

  return (
    <SettlementStatementView
      statementQuery={statementQuery}
      tripId={statement?.tripId ?? ''}
      settlementId={settlementId}
      myTripMemberId={statement?.tripMemberId ?? null}
      onRefresh={handleRefresh}
      onPressBack={handlePressBack}
      onPressExpenses={handlePressExpenses}
    />
  );
}

import { router, useNavigation } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettlementStatementQuery } from '@/features/settlement/hooks/useSettlementStatementQuery';
import { SettlementStatementExpenseCard } from '@/features/settlement/statement/components/SettlementStatementExpenseCard';
import { SettlementStatementShareCard } from '@/features/settlement/statement/components/SettlementStatementShareCard';
import { SettlementStatementSkeleton } from '@/features/settlement/statement/components/SettlementStatementSkeleton';
import { SettlementStatementSummary } from '@/features/settlement/statement/components/SettlementStatementSummary';
import { StatementCurrencyHeading } from '@/features/settlement/statement/components/StatementCurrencyHeading';
import { StatementErrorView } from '@/features/settlement/statement/components/StatementErrorView';
import { StatementNavigationHeader } from '@/features/settlement/statement/components/StatementNavigationHeader';
import { buildStatementSections } from '@/features/settlement/statement/settlementStatement';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Text } from '@/shared/ui/Text';

const TITLE = '정산 상세 내역';
// 정산 상세 내역과 내 정산서 두 화면을 닫는다.
const STATEMENT_FLOW_DEPTH = 2;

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
  const navigation = useNavigation();
  const statementQuery = useSettlementStatementQuery(
    tripId,
    settlementId,
    tripMemberId,
  );
  const statement = statementQuery.data;
  const isSkeletonVisible = useSkeletonVisible(statementQuery.isPending);

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else
      router.replace({
        pathname:
          '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]',
        params: { tripId, settlementId, tripMemberId },
      });
  }

  // 내 정산서가 flows 스택의 첫 화면이면(하단 탭에서 진입) 스택 안에서 닫을 화면이 모자라 flows 스택째 닫는다.
  function handlePressClose() {
    const index = navigation.getState()?.index ?? 0;
    if (index >= STATEMENT_FLOW_DEPTH) {
      router.dismiss(STATEMENT_FLOW_DEPTH);
      return;
    }
    const parent = navigation.getParent();
    if (parent?.canGoBack()) {
      parent.goBack();
      return;
    }
    router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
  }

  function handleRetry() {
    void statementQuery.refetch();
  }

  function renderContent() {
    if (statementQuery.isPending || isSkeletonVisible) {
      return isSkeletonVisible ? <SettlementStatementSkeleton /> : null;
    }
    if (!statement) {
      return (
        <StatementErrorView
          error={statementQuery.error}
          onRetry={handleRetry}
        />
      );
    }
    const isByCurrency = statement.settlementMethod === 'BY_CURRENCY';
    return (
      <View className="gap-30">
        <SettlementStatementSummary statement={statement} />
        <View className="gap-18">
          <View className="gap-10">
            {buildStatementSections(statement).map((section) => (
              <View key={section.currency}>
                {isByCurrency ? (
                  <StatementCurrencyHeading currency={section.currency} />
                ) : null}
                <SettlementStatementShareCard section={section} />
              </View>
            ))}
            <Text className="text-caption-1 text-secondary pl-2 font-medium">
              환율은 이 정산서에 적용된 기준이에요.
            </Text>
          </View>
          <Text className="text-body-1 text-primary font-semibold">
            전체 결제 내역
          </Text>
          <View className="gap-10">
            {statement.expenses.map((expense) => (
              <SettlementStatementExpenseCard
                key={expense.expenseId}
                expense={expense}
              />
            ))}
          </View>
          <Text className="text-caption-2 text-secondary font-normal">
            {
              '내 부담액은 전체 지출 중 내가 실사용해 부담하는 금액이며,\n내가 결제자로 지불한 ‘나의 총 결제액’과는 달라요.'
            }
          </Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-gray-1 flex-1"
    >
      <StatementNavigationHeader
        title={TITLE}
        onPressBack={handlePressBack}
        onPressClose={handlePressClose}
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-24 pb-24 pt-20"
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
    </SafeAreaView>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useSettlementStatementQuery } from '@/features/settlement/hooks/useSettlementStatementQuery';
import { SettlementStatementSkeleton } from '@/features/settlement/statement/components/SettlementStatementSkeleton';
import { SettlementStatementSummary } from '@/features/settlement/statement/components/SettlementStatementSummary';
import { StatementCurrencyChips } from '@/features/settlement/statement/components/StatementCurrencyChips';
import { StatementCurrencySection } from '@/features/settlement/statement/components/StatementCurrencySection';
import { StatementDeletedNotice } from '@/features/settlement/statement/components/StatementDeletedNotice';
import {
  buildStatementSections,
  filterStatementSections,
  getStatementCurrencies,
} from '@/features/settlement/statement/settlementStatement';
import { parseApiError } from '@/lib/apiError';
import type { Currency } from '@/shared/currency';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { CloseSmIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';

const TITLE = '내 정산서';
const NOT_FOUND_MESSAGE = '정산서를 찾을 수 없어요.';
const LOAD_FAILED_MESSAGE = '정산서를 불러오지 못했어요.';

type SettlementStatementScreenProps = {
  tripId: string;
  settlementId: string;
  tripMemberId: string;
};

export function SettlementStatementScreen({
  tripId,
  settlementId,
  tripMemberId,
}: SettlementStatementScreenProps) {
  const statementQuery = useSettlementStatementQuery(
    tripId,
    settlementId,
    tripMemberId,
  );
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(
    null,
  );
  const statement = statementQuery.data;
  const isSkeletonVisible = useSkeletonVisible(statementQuery.isPending);

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
  }

  function handleChangeCurrency(currency: Currency | null) {
    setSelectedCurrency(currency);
  }

  function handleRetry() {
    void statementQuery.refetch();
  }

  function handlePressShare() {}

  function handlePressSave() {}

  function renderContent() {
    if (statementQuery.isPending || isSkeletonVisible) {
      return isSkeletonVisible ? <SettlementStatementSkeleton /> : null;
    }
    if (!statement) {
      const isNotFound = parseApiError(statementQuery.error)?.status === 404;
      return (
        <View className="flex-1 items-center justify-center gap-12 py-40">
          <Text className="text-label-1 text-primary text-center font-medium">
            {isNotFound ? NOT_FOUND_MESSAGE : LOAD_FAILED_MESSAGE}
          </Text>
          {isNotFound ? null : (
            <Button
              label="다시 시도"
              variant="inline"
              onPress={handleRetry}
              className="self-center"
            />
          )}
        </View>
      );
    }
    const currencies = getStatementCurrencies(statement);
    const isByCurrency = statement.settlementMethod === 'BY_CURRENCY';
    const visibleCurrency =
      selectedCurrency !== null && currencies.includes(selectedCurrency)
        ? selectedCurrency
        : null;
    const sections = filterStatementSections(
      buildStatementSections(statement),
      isByCurrency ? visibleCurrency : null,
    );
    return (
      <View className="gap-30">
        <SettlementStatementSummary statement={statement} />
        {isByCurrency ? (
          <StatementCurrencyChips
            currencies={currencies}
            value={visibleCurrency}
            onChange={handleChangeCurrency}
          />
        ) : null}
        <View className="gap-8">
          <View className="gap-18">
            {sections.map((section) => (
              <StatementCurrencySection
                key={section.currency}
                section={section}
                statement={statement}
                hasHeading={isByCurrency}
              />
            ))}
            {statement.hasDeletedRecords ? <StatementDeletedNotice /> : null}
          </View>
          <Text className="text-caption-2 text-secondary font-normal">
            {
              '각 지출에 기록된 환율을 기준으로 계산되었어요.\n상세 항목 및 환율을 확인하려면 '
            }
            <Text className="text-caption-2 text-sky-80 font-semibold">
              상세 내역 보기
            </Text>
            를 통해 확인해주세요.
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
      <NavigationHeader
        title={TITLE}
        onPressBack={handlePressBack}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            onPress={handlePressBack}
            className="h-[44px] w-[44px] items-center justify-center"
          >
            <CloseSmIcon />
          </Pressable>
        }
      />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-24 pb-24 pt-20"
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
      {statement ? (
        <View className="flex-row gap-12 px-24 pb-8 pt-8">
          <Button
            label="공유"
            variant="light"
            onPress={handlePressShare}
            className="flex-1"
          />
          <Button
            label="이미지로 저장"
            onPress={handlePressSave}
            className="flex-1"
          />
        </View>
      ) : null}
    </SafeAreaView>
  );
}

import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { useReceiveTransferMutation } from '@/features/settlement/hooks/useReceiveTransferMutation';
import { useSettlementStatementQuery } from '@/features/settlement/hooks/useSettlementStatementQuery';
import type { SettlementTransfer } from '@/features/settlement/settlementSchema';
import { ReceivedCheck } from '@/features/settlement/statement/components/ReceivedCheck';
import { SettlementStatementSkeleton } from '@/features/settlement/statement/components/SettlementStatementSkeleton';
import { SettlementStatementSummary } from '@/features/settlement/statement/components/SettlementStatementSummary';
import { StatementCurrencyChips } from '@/features/settlement/statement/components/StatementCurrencyChips';
import { StatementCurrencySection } from '@/features/settlement/statement/components/StatementCurrencySection';
import { StatementDeletedNotice } from '@/features/settlement/statement/components/StatementDeletedNotice';
import {
  getReceiveCheckState,
  getReceiveTransferErrorMessage,
  isReceiptConflictError,
} from '@/features/settlement/statement/settlementReceipt';
import {
  buildStatementSections,
  filterStatementSections,
  findMyTripMemberId,
  getStatementCurrencies,
  isMyStatement,
} from '@/features/settlement/statement/settlementStatement';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { parseApiError } from '@/lib/apiError';
import type { Currency } from '@/shared/currency';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { CloseSmIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';

const TITLE = '내 정산서';
const NOT_FOUND_MESSAGE = '정산서를 찾을 수 없어요.';
const LOAD_FAILED_MESSAGE = '정산서를 불러오지 못했어요.';
const RECEIVE_DIALOG_DESCRIPTION = [
  '받은 사람이 Billit을 사용하고 있을 경우,\n받은 사람의 정산서에 표시돼요.',
  '되돌릴 수 없으니, 실제로 송금받은\n경우에만 눌러주세요.',
];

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
  const tripQuery = useTripQuery(tripId);
  const currentMemberId = useCurrentMemberId(tripQuery.data);
  const receiveMutation = useReceiveTransferMutation(tripId, settlementId);
  const [pendingTransfer, setPendingTransfer] =
    useState<SettlementTransfer | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const statement = statementQuery.data;
  const myTripMemberId = tripQuery.data
    ? findMyTripMemberId(tripQuery.data.participants, currentMemberId)
    : null;
  const isSkeletonVisible = useSkeletonVisible(statementQuery.isPending);

  useRefetchOnScreenFocus(statementQuery.refetch);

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

  function handlePressReceive(transfer: SettlementTransfer) {
    setPendingTransfer(transfer);
  }

  function handleCloseReceiveDialog() {
    setPendingTransfer(null);
  }

  function handleConfirmReceive() {
    if (!pendingTransfer) return;
    receiveMutation.mutate(pendingTransfer.transferId, {
      onSuccess: () => {
        setPendingTransfer(null);
      },
      onError: (error) => {
        setPendingTransfer(null);
        setToastMessage(getReceiveTransferErrorMessage(error));
        if (isReceiptConflictError(error)) void statementQuery.refetch();
      },
    });
  }

  function handleDismissToast() {
    setToastMessage(null);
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
    const renderReceiveFooter = isMyStatement(statement, myTripMemberId)
      ? (transfer: SettlementTransfer) => (
          <ReceivedCheck
            transfer={transfer}
            state={getReceiveCheckState({
              transfer,
              statement,
              myTripMemberId,
            })}
            onPress={handlePressReceive}
          />
        )
      : undefined;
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
                renderReceiveFooter={renderReceiveFooter}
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
      <ConfirmDialog
        visible={pendingTransfer !== null}
        title="‘받았어요’로 표시할까요?"
        description={RECEIVE_DIALOG_DESCRIPTION}
        cancelLabel="아니오"
        confirmLabel="네"
        confirmVariant="primary"
        onCancel={handleCloseReceiveDialog}
        onConfirm={handleConfirmReceive}
        isConfirming={receiveMutation.isPending}
      />
      {toastMessage ? (
        <Toast message={toastMessage} onDismiss={handleDismissToast} />
      ) : null}
    </SafeAreaView>
  );
}

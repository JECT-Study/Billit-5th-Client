import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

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
import { StatementPhotoPermissionDialog } from '@/features/settlement/statement/components/StatementPhotoPermissionDialog';
import { StatementErrorView } from '@/features/settlement/statement/components/StatementErrorView';
import { StatementNavigationHeader } from '@/features/settlement/statement/components/StatementNavigationHeader';
import { useStatementCapture } from '@/features/settlement/statement/hooks/useStatementCapture';
import type { StatementImageResult } from '@/features/settlement/statement/services/statementImage';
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
import type { Currency } from '@/shared/currency';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientBackground } from '@/shared/ui/GradientBackground';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const SHARE_NOTICE =
  '정산서에는 참여자의 닉네임과 송금 금액이 포함돼요.\n공유 대상을 확인해 주세요.';
const TITLE = '내 정산서';
const BOTTOM_OVERLAY_HEIGHT = 126;

type StatementToast = {
  message: string;
  variant: 'standard' | 'compact';
};
const IMAGE_RESULT_TOASTS: Record<
  Exclude<
    StatementImageResult,
    'shared' | 'permissionDenied' | 'permissionBlocked'
  >,
  StatementToast
> = {
  saved: { message: '이미지를 저장했어요', variant: 'compact' },
  shareUnavailable: {
    message: '이 기기에서는 이미지를 공유할 수 없어요.',
    variant: 'standard',
  },
  failed: {
    message: '이미지를 만들지 못했어요. 다시 시도해주세요.',
    variant: 'standard',
  },
};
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
  const [toast, setToast] = useState<StatementToast | null>(null);
  const [isPermissionDialogVisible, setIsPermissionDialogVisible] =
    useState(false);
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const insets = useSafeAreaInsets();
  const {
    contentRef,
    isBusy: isCapturing,
    save: saveImage,
    share: shareImage,
  } = useStatementCapture();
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

  function handleRefresh() {
    setIsManualRefresh(true);
    void Promise.all([statementQuery.refetch(), tripQuery.refetch()]).finally(
      () => setIsManualRefresh(false),
    );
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
        setToast({
          message: getReceiveTransferErrorMessage(error),
          variant: 'standard',
        });
        if (isReceiptConflictError(error)) void statementQuery.refetch();
      },
    });
  }

  function handleDismissToast() {
    setToast(null);
  }

  function handlePressExpenses() {
    router.push({
      pathname:
        '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]/expenses',
      params: { tripId, settlementId, tripMemberId },
    });
  }

  function showImageResult(result: StatementImageResult | null) {
    if (result === null || result === 'shared' || result === 'permissionDenied')
      return;
    if (result === 'permissionBlocked') {
      setIsPermissionDialogVisible(true);
      return;
    }
    setToast(IMAGE_RESULT_TOASTS[result]);
  }

  async function handlePressShare() {
    showImageResult(await shareImage());
  }

  async function handlePressSave() {
    showImageResult(await saveImage());
  }

  function handleClosePermissionDialog() {
    setIsPermissionDialogVisible(false);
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
    const currencies = getStatementCurrencies(statement);
    const isByCurrency = statement.settlementMethod === 'BY_CURRENCY';
    const visibleCurrency =
      selectedCurrency !== null && currencies.includes(selectedCurrency)
        ? selectedCurrency
        : null;
    const renderTransferFooter = isMyStatement(statement, myTripMemberId)
      ? (transfer: SettlementTransfer) => (
          <ReceivedCheck
            transfer={transfer}
            state={getReceiveCheckState({
              transfer,
              statement,
              myTripMemberId,
            })}
            label={
              transfer.senderTripMemberId === myTripMemberId
                ? '보냈어요'
                : '받았어요'
            }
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
                renderTransferFooter={renderTransferFooter}
              />
            ))}
            {statement.hasDeletedRecords ? <StatementDeletedNotice /> : null}
          </View>
          <Text className="text-caption-2 text-secondary font-normal">
            {
              '각 지출에 기록된 환율을 기준으로 계산되었어요.\n상세 항목 및 환율을 확인하려면 '
            }
            <Text
              accessibilityRole="link"
              onPress={handlePressExpenses}
              className="text-caption-2 text-sky-80 font-semibold"
            >
              상세 내역 보기
            </Text>
            를 통해 확인해주세요.
          </Text>
          <Text className="text-caption-2 text-secondary font-normal">
            {SHARE_NOTICE}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="bg-gray-1 flex-1">
      <StatementNavigationHeader title={TITLE} onPressBack={handlePressBack} />
      <ScrollView
        ref={contentRef}
        className="flex-1"
        contentContainerClassName="bg-gray-1 grow px-24 pt-20"
        contentContainerStyle={{
          paddingBottom: statement
            ? BOTTOM_OVERLAY_HEIGHT + insets.bottom
            : 24 + insets.bottom,
        }}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefresh}
            onRefresh={handleRefresh}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
      {statement ? (
        <View
          pointerEvents="box-none"
          className="absolute bottom-0 left-0 right-0 flex-row items-end gap-12 px-24"
          style={{
            height: BOTTOM_OVERLAY_HEIGHT + insets.bottom,
            paddingBottom: insets.bottom + 8,
          }}
        >
          <GradientBackground
            startColor={COLORS.white}
            startOpacity={0}
            endColor={COLORS.white}
            endOffset={0.65}
          />
          <Button
            label="공유"
            variant="light"
            onPress={handlePressShare}
            isDisabled={isCapturing}
            className="flex-1"
          />
          <Button
            label="이미지로 저장"
            onPress={handlePressSave}
            isDisabled={isCapturing}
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
      <StatementPhotoPermissionDialog
        visible={isPermissionDialogVisible}
        onClose={handleClosePermissionDialog}
      />
      {toast ? (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={handleDismissToast}
        />
      ) : null}
    </SafeAreaView>
  );
}

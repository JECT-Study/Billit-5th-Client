import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { SettlementDetailSkeleton } from '@/features/settlement/detail/components/SettlementDetailSkeleton';
import { SettlementParticipantRow } from '@/features/settlement/detail/components/SettlementParticipantRow';
import { SettlementTotalCard } from '@/features/settlement/detail/components/SettlementTotalCard';
import {
  canCancelSettlement,
  getCancelSettlementErrorMessage,
  getSettlementParticipants,
  SETTLEMENT_CANCEL_NOT_ALLOWED_MESSAGE,
  SETTLEMENT_DELETED_RECORDS_NOTICE,
} from '@/features/settlement/detail/settlementDetail';
import { useCancelSettlementMutation } from '@/features/settlement/hooks/useCancelSettlementMutation';
import { useSettlementQuery } from '@/features/settlement/hooks/useSettlementQuery';
import { formatSettlementTitle } from '@/features/settlement/settlementDisplay';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { canEditTrip } from '@/features/trip/tripPermission';
import { parseApiError } from '@/lib/apiError';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { GradientText } from '@/shared/ui/GradientText';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { Toast } from '@/shared/ui/Toast';
import { COLORS } from '@/theme/theme.generated';

const TITLE = '정산서 상세 페이지';
const NOT_FOUND_MESSAGE = '정산서를 찾을 수 없어요.';
const LOAD_FAILED_MESSAGE = '정산서를 불러오지 못했어요.';

type SettlementDetailScreenProps = {
  tripId: string;
  settlementId: string;
};

export function SettlementDetailScreen({
  tripId,
  settlementId,
}: SettlementDetailScreenProps) {
  const settlementQuery = useSettlementQuery(tripId, settlementId);
  const tripQuery = useTripQuery(tripId);
  const currentMemberId = useCurrentMemberId(tripQuery.data);
  const cancelMutation = useCancelSettlementMutation(tripId);
  const [isCancelDialogVisible, setIsCancelDialogVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const detail = settlementQuery.data;
  const trip = tripQuery.data;
  const isPending = settlementQuery.isPending || tripQuery.isPending;
  const isSkeletonVisible = useSkeletonVisible(isPending);

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else router.replace({ pathname: '/trips/[tripId]', params: { tripId } });
  }

  function handlePressParticipant(tripMemberId: string) {
    router.push({
      pathname:
        '/trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]',
      params: { tripId, settlementId, tripMemberId },
    });
  }

  function handlePressCancel() {
    if (!detail) return;
    if (!canCancelSettlement(detail)) {
      setToastMessage(SETTLEMENT_CANCEL_NOT_ALLOWED_MESSAGE);
      return;
    }
    setIsCancelDialogVisible(true);
  }

  function handleCloseCancelDialog() {
    setIsCancelDialogVisible(false);
  }

  function handleConfirmCancel() {
    cancelMutation.mutate(settlementId, {
      onSuccess: () => {
        setIsCancelDialogVisible(false);
        const destination = {
          pathname: '/trips/[tripId]' as const,
          params: { tripId, settlementCanceled: '1' },
        };
        if (router.canDismiss()) router.dismissTo(destination);
        else router.replace(destination);
      },
      onError: (error) => {
        setIsCancelDialogVisible(false);
        setToastMessage(getCancelSettlementErrorMessage(error));
        if (parseApiError(error)?.status === 409)
          void settlementQuery.refetch();
      },
    });
  }

  function handleDismissToast() {
    setToastMessage(null);
  }

  function handleRetry() {
    if (settlementQuery.isError) void settlementQuery.refetch();
    if (tripQuery.isError) void tripQuery.refetch();
  }

  function renderContent() {
    if (isPending || isSkeletonVisible) {
      return isSkeletonVisible ? <SettlementDetailSkeleton /> : null;
    }
    if (!detail || !trip) {
      const isNotFound = parseApiError(settlementQuery.error)?.status === 404;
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
    const participants = getSettlementParticipants(
      detail.tripMemberIds,
      trip.participants,
      currentMemberId,
    );
    return (
      <View className="gap-[22px]">
        <GradientText
          text={formatSettlementTitle(detail.createdAt)}
          size="title-3"
          family="suit-bold"
          className="text-title-3 font-bold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
          accessibilityRole="header"
        />
        <View className="gap-8">
          <SettlementTotalCard
            totals={detail.totals}
            expenseCount={detail.expenseCount}
          />
          {detail.hasDeletedRecords ? (
            <Text className="text-caption-1 text-muted font-medium">
              {SETTLEMENT_DELETED_RECORDS_NOTICE}
            </Text>
          ) : null}
          <View>
            {participants.map((participant) => (
              <SettlementParticipantRow
                key={participant.tripMemberId}
                participant={participant}
                onPress={handlePressParticipant}
              />
            ))}
          </View>
        </View>
      </View>
    );
  }

  // 이미 취소된 정산은 다시 취소할 대상이 없어 버튼을 숨긴다.
  const isCancelButtonVisible =
    detail !== undefined &&
    trip !== undefined &&
    canEditTrip(trip) &&
    detail.status !== 'CANCELED';

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title={TITLE} onPressBack={handlePressBack} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-24 pb-24 pt-32"
        showsVerticalScrollIndicator={false}
      >
        {renderContent()}
      </ScrollView>
      {isCancelButtonVisible ? (
        <View className="px-24 pb-8 pt-8">
          <Button
            label="정산 취소하기"
            variant="light"
            onPress={handlePressCancel}
          />
        </View>
      ) : null}
      <ConfirmDialog
        visible={isCancelDialogVisible}
        title="이 정산을 취소할까요?"
        description={'정산을 취소하면, 포함된\n결제 내역을 수정할 수 있습니다.'}
        cancelLabel="아니요"
        confirmLabel="취소"
        onCancel={handleCloseCancelDialog}
        onConfirm={handleConfirmCancel}
        isConfirming={cancelMutation.isPending}
      />
      {toastMessage ? (
        <Toast message={toastMessage} onDismiss={handleDismissToast} />
      ) : null}
    </SafeAreaView>
  );
}

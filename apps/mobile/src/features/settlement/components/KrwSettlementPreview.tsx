import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import type { SettlementPreview } from '@/features/settlement/settlementSchema';
import {
  formatSettlementKrw,
  getParticipantLabel,
  getVisibleParticipantExpenses,
} from '@/features/settlement/settlementPreviewDisplay';
import type { Participant, TripDetail } from '@/features/trip/tripDetailSchema';
import { CaretDownMdIcon, CaretUpMdIcon } from '@/shared/ui/icons';
import { ProfileAvatar } from '@/shared/ui/ProfileAvatar';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Balance = SettlementPreview['balances'][number];

function BalanceRow({
  balance,
  participant,
  currentMemberId,
}: {
  balance: Balance;
  participant?: Participant;
  currentMemberId: string | null;
}) {
  const [isExpanded, setExpanded] = useState(false);
  const isWithdrawn =
    !participant || participant.participantStatus === 'WITHDRAWN';
  const expenses = getVisibleParticipantExpenses(balance.expenses);
  const canExpand = !isWithdrawn && expenses.length > 0;
  return (
    <View className="gap-12 py-12">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          expanded: canExpand && isExpanded,
          disabled: !canExpand,
        }}
        disabled={!canExpand}
        onPress={() => setExpanded((current) => !current)}
        className="flex-row items-center justify-between"
      >
        <View className="flex-1 flex-row items-center gap-6">
          <ProfileAvatar
            imageUrl={participant?.profileImageUrl}
            size={28}
            tone="subtle"
          />
          <Text
            numberOfLines={1}
            className={`text-label-1 shrink font-semibold ${isWithdrawn ? 'text-gray-4' : 'text-black'}`}
          >
            {getParticipantLabel(participant, currentMemberId)}
          </Text>
        </View>
        <View className="flex-row items-center">
          <Text className="text-headline-1 font-semibold text-black">
            {formatSettlementKrw(balance.shareAmount)}
          </Text>
          {canExpand && isExpanded ? (
            <CaretUpMdIcon color={COLORS['gray-4']} />
          ) : canExpand ? (
            <CaretDownMdIcon color={COLORS['gray-4']} />
          ) : null}
        </View>
      </Pressable>
      {canExpand && isExpanded ? (
        <View className="bg-gray-1 rounded-8 gap-6 px-8 py-10">
          {expenses.map((detail) => (
            <View
              key={detail.expenseId}
              className="flex-row items-center justify-between gap-12"
            >
              <Text
                numberOfLines={1}
                className="text-caption-2 text-gray-5 flex-1"
              >
                {detail.name}
              </Text>
              <Text className="text-caption-2 text-secondary font-semibold">
                {detail.currency === 'KRW'
                  ? formatSettlementKrw(detail.shareAmount)
                  : formatExpenseAmount(detail.shareAmount, detail.currency)}
                {detail.currency !== 'KRW' ? (
                  <Text className="text-black">
                    ({formatSettlementKrw(detail.shareAmountKrw)})
                  </Text>
                ) : null}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function KrwSettlementPreview({
  preview,
  trip,
  currentMemberId,
}: {
  preview: SettlementPreview;
  trip: TripDetail;
  currentMemberId: string | null;
}) {
  const participantById = new Map(
    trip.participants.map((person) => [person.tripMemberId, person]),
  );
  const total = preview.totals.find((item) => item.currency === 'KRW');
  return (
    <View>
      <View className="pt-18 px-24">
        <View className="bg-sky-10 rounded-12 py-18 gap-14 px-12">
          <View className="flex-row items-center justify-between">
            <View className="bg-sky-20 rounded-6 h-24 justify-center px-10">
              <Text className="text-caption-2 text-sky-90 font-semibold">
                원화 통합 정산
              </Text>
            </View>
            <Text className="text-caption-2 text-secondary font-semibold">
              전체 {preview.expenseCount}건
            </Text>
          </View>
          {total ? (
            <Text className="text-heading-1 px-4 font-semibold text-black">
              총 {formatSettlementKrw(total.amount)}
            </Text>
          ) : null}
        </View>
      </View>
      <View className="pl-30 gap-2 pb-20 pr-24 pt-20">
        <Text className="text-body-1 font-semibold text-black">
          참여자별 내역
        </Text>
        <View>
          {preview.balances.map((balance) => (
            <BalanceRow
              key={balance.tripMemberId}
              balance={balance}
              participant={participantById.get(balance.tripMemberId)}
              currentMemberId={currentMemberId}
            />
          ))}
        </View>
      </View>
      <View className="bg-gray-2 h-6" />
      <View className="pl-30 pr-30 gap-12 pb-20 pt-20">
        <Text className="text-body-1 font-semibold text-black">
          최종 송금관계
        </Text>
        <View className="gap-[5px]">
          {preview.transfers.length ? (
            preview.transfers.map((transfer, index) => (
              <View
                key={`${transfer.senderTripMemberId}-${transfer.receiverTripMemberId}-${index}`}
                className="flex-row items-center justify-between gap-8 py-12"
              >
                <View className="flex-1 flex-row items-center gap-6">
                  <Text
                    numberOfLines={1}
                    className="text-label-1 shrink font-semibold text-black"
                  >
                    {getParticipantLabel(
                      participantById.get(transfer.senderTripMemberId),
                      currentMemberId,
                    )}
                  </Text>
                  <Text className="text-label-1 font-semibold text-black">
                    →
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-label-1 shrink font-semibold text-black"
                  >
                    {getParticipantLabel(
                      participantById.get(transfer.receiverTripMemberId),
                      currentMemberId,
                    )}
                  </Text>
                </View>
                <View className="flex-row items-center gap-6">
                  <Text className="text-label-1 font-semibold text-black">
                    {formatSettlementKrw(transfer.amount).slice(0, -1)}
                  </Text>
                  <Text className="text-label-1 text-secondary font-semibold">
                    원
                  </Text>
                </View>
              </View>
            ))
          ) : (
            <Text className="text-secondary">송금할 내역이 없어요.</Text>
          )}
        </View>
      </View>
    </View>
  );
}

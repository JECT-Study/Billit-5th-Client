import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import type { SettlementPreview } from '@/features/settlement/settlementSchema';
import {
  CURRENCY_NAMES,
  formatSettlementAmount,
  formatSettlementKrw,
  getParticipantLabel,
  getVisibleParticipantExpenses,
} from '@/features/settlement/settlementPreviewDisplay';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import type { Currency } from '@/shared/currency';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import {
  CaretDownMdIcon,
  CaretRightSmIcon,
  CaretUpMdIcon,
} from '@/shared/ui/icons';
import { ProfileAvatar } from '@/shared/ui/ProfileAvatar';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  preview: SettlementPreview;
  trip: TripDetail;
  currentMemberId: string | null;
};

function CurrencyBalanceRow({
  balance,
  label,
  profileImageUrl,
  isWithdrawn,
}: {
  balance: SettlementPreview['balances'][number];
  label: string;
  profileImageUrl: string | null | undefined;
  isWithdrawn: boolean;
}) {
  const [isExpanded, setExpanded] = useState(false);
  const expenses = getVisibleParticipantExpenses(
    balance.expenses,
    balance.currency,
  );
  const canExpand = !isWithdrawn && expenses.length > 0;

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{
          expanded: canExpand && isExpanded,
          disabled: !canExpand,
        }}
        disabled={!canExpand}
        onPress={() => setExpanded((current) => !current)}
        className="flex-row items-center justify-between px-8 py-10"
      >
        <View className="flex-1 flex-row items-center gap-6">
          <ProfileAvatar imageUrl={profileImageUrl} size={28} tone="subtle" />
          <Text
            numberOfLines={1}
            className={`text-label-1 shrink font-semibold ${isWithdrawn ? 'text-gray-4' : 'text-black'}`}
          >
            {label}
          </Text>
        </View>
        <Text className="text-label-1 font-semibold text-black">
          {formatExpenseAmount(balance.shareAmount, balance.currency)}
        </Text>
        {canExpand && isExpanded ? (
          <CaretUpMdIcon color={COLORS['gray-8']} />
        ) : canExpand ? (
          <CaretDownMdIcon color={COLORS['gray-8']} />
        ) : null}
      </Pressable>
      {canExpand && isExpanded ? (
        <View className="bg-gray-1 rounded-8 gap-6 px-8 py-10">
          {expenses.map((expense) => (
            <View
              key={expense.expenseId}
              className="flex-row items-center justify-between gap-12"
            >
              <Text
                numberOfLines={1}
                className="text-caption-2 text-gray-5 flex-1"
              >
                {expense.name}
              </Text>
              <Text className="text-caption-2 text-secondary font-semibold">
                {expense.currency === 'KRW'
                  ? formatSettlementKrw(expense.shareAmount)
                  : formatExpenseAmount(expense.shareAmount, expense.currency)}
                {expense.currency !== 'KRW' ? (
                  <Text className="text-black">
                    ({formatSettlementKrw(expense.shareAmountKrw)})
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

export function ByCurrencySettlementPreview({
  preview,
  trip,
  currentMemberId,
}: Props) {
  const [currency, setCurrency] = useState<Currency | 'ALL'>('ALL');
  const participantById = new Map(
    trip.participants.map((person) => [person.tripMemberId, person]),
  );
  const label = (tripMemberId: string) =>
    getParticipantLabel(participantById.get(tripMemberId), currentMemberId);
  const isWithdrawn = (tripMemberId: string) => {
    const participant = participantById.get(tripMemberId);
    return !participant || participant.participantStatus === 'WITHDRAWN';
  };
  const visibleTotals = preview.totals.filter(
    (total) => currency === 'ALL' || total.currency === currency,
  );

  return (
    <View className="pt-18 gap-24 px-24">
      <View className="bg-sky-10 rounded-12 py-18 gap-14 px-12">
        <View className="flex-row items-center justify-between">
          <View className="bg-sky-20 rounded-6 h-24 justify-center px-10">
            <Text className="text-caption-2 text-sky-90 font-semibold">
              결제 통화별 정산
            </Text>
          </View>
          <Text className="text-caption-2 text-secondary font-semibold">
            전체 {preview.expenseCount}건
          </Text>
        </View>
        <View className="gap-8">
          {preview.totals.map((total) => (
            <View
              key={total.currency}
              className="flex-row items-center justify-between pl-4"
            >
              <Text className="text-label-1 text-black">
                {total.currency} ({CURRENCY_NAMES[total.currency]})
              </Text>
              <Text className="text-label-1 font-semibold text-black">
                {formatSettlementAmount(total.amount)}
              </Text>
            </View>
          ))}
        </View>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="gap-6"
      >
        {(
          ['ALL', ...preview.totals.map((total) => total.currency)] as const
        ).map((code) => {
          const isSelected = currency === code;
          return (
            <Pressable
              key={code}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              onPress={() => setCurrency(code)}
              className={`rounded-full px-10 py-6 ${isSelected ? 'bg-gray-8' : 'bg-gray-1'}`}
            >
              <Text
                className={`text-label-1 font-semibold ${isSelected ? 'text-white' : 'text-secondary'}`}
              >
                {code === 'ALL' ? '전체' : `${code} (${CURRENCY_NAMES[code]})`}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
      {visibleTotals.map((total) => {
        const balances = preview.balances.filter(
          (balance) => balance.currency === total.currency,
        );
        const transfers = preview.transfers.filter(
          (transfer) => transfer.currency === total.currency,
        );
        return (
          <View key={total.currency} className="gap-18">
            <View className="border-gray-3 flex-row items-center justify-between border-b px-4 py-8">
              <View className="flex-row items-center gap-8">
                <CurrencyFlag currency={total.currency} />
                <View>
                  <Text className="text-body-1 font-semibold text-black">
                    {CURRENCY_NAMES[total.currency]} 정산
                  </Text>
                  <Text className="text-caption-1 text-secondary">
                    {total.expenseCount}건
                  </Text>
                </View>
              </View>
              <View className="items-end">
                <Text className="text-body-1 font-semibold text-black">
                  {formatExpenseAmount(total.amount, total.currency)}
                </Text>
                {total.currency !== 'KRW' ? (
                  <Text className="text-caption-1 text-secondary">
                    {formatSettlementKrw(total.amountKrw)}
                  </Text>
                ) : null}
              </View>
            </View>
            <View>
              {balances.map((balance) => (
                <CurrencyBalanceRow
                  key={balance.tripMemberId}
                  balance={balance}
                  label={label(balance.tripMemberId)}
                  profileImageUrl={
                    participantById.get(balance.tripMemberId)?.profileImageUrl
                  }
                  isWithdrawn={isWithdrawn(balance.tripMemberId)}
                />
              ))}
            </View>
            <View className="gap-10">
              <Text className="text-caption-1 font-semibold text-black">
                최종 송금관계
              </Text>
              {transfers.length ? (
                transfers.map((transfer, index) => (
                  <View
                    key={`${transfer.senderTripMemberId}-${transfer.receiverTripMemberId}-${index}`}
                    className="bg-sky-10 rounded-8 flex-row items-center justify-between gap-8 px-8 py-12"
                  >
                    <View className="flex-1 flex-row items-center gap-6">
                      <Text
                        numberOfLines={1}
                        className="text-label-1 shrink font-semibold text-black"
                      >
                        {label(transfer.senderTripMemberId)}
                      </Text>
                      <CaretRightSmIcon color={COLORS.black} />
                      <Text
                        numberOfLines={1}
                        className="text-label-1 shrink font-semibold text-black"
                      >
                        {label(transfer.receiverTripMemberId)}
                      </Text>
                    </View>
                    <Text className="text-label-1 font-semibold text-black">
                      {formatExpenseAmount(transfer.amount, transfer.currency)}
                    </Text>
                  </View>
                ))
              ) : (
                <Text className="text-caption-1 text-secondary">
                  송금할 내역이 없어요.
                </Text>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

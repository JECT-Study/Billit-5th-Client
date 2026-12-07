import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import {
  formatExpenseItemName,
  formatExpenseMemberName,
  getExpenseItemNetAmount,
} from '@/features/expense/detail/expenseDetailDisplay';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import { ExpenseParticipantChips } from '@/features/expense/shared/components/ExpenseParticipantChips';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { CaretDownMdIcon, CaretUpMdIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';

type ExpenseItemListProps = {
  expense: Pick<ExpenseDetail, 'currency' | 'items'>;
  participants: Participant[];
  currentMemberId: string | null;
};

export function ExpenseItemList({
  expense,
  participants,
  currentMemberId,
}: ExpenseItemListProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const CaretIcon = isExpanded ? CaretUpMdIcon : CaretDownMdIcon;

  function handleToggle() {
    setIsExpanded((current) => !current);
  }

  function participantName(participant: Participant) {
    return formatExpenseMemberName(
      participants,
      participant.tripMemberId,
      currentMemberId,
    );
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="품목별 부담 내역"
        accessibilityState={{ expanded: isExpanded }}
        onPress={handleToggle}
        className="flex-row items-center justify-between"
      >
        <Text className="text-label-1 text-secondary font-semibold">
          품목별 부담 내역
        </Text>
        <CaretIcon />
      </Pressable>
      {isExpanded ? (
        <View className="mt-12 gap-12">
          {expense.items.map((item) => (
            <View key={item.expenseItemId} className="gap-12 py-12">
              <View className="flex-row items-center justify-between gap-12 px-4">
                <Text
                  numberOfLines={1}
                  className="text-label-1 text-strong shrink font-semibold"
                >
                  {formatExpenseItemName(item)}
                </Text>
                <Text className="text-label-1 text-strong font-semibold">
                  {formatExpenseAmount(
                    getExpenseItemNetAmount(item),
                    expense.currency,
                  )}
                </Text>
              </View>
              <View className="gap-4 px-4">
                <Text className="text-caption-1 text-secondary px-4 font-medium">
                  정산 대상자: {item.tripMemberIds.length}명
                </Text>
                <ExpenseParticipantChips
                  participants={participants}
                  selectedIds={item.tripMemberIds}
                  getName={participantName}
                  tone="neutral"
                />
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

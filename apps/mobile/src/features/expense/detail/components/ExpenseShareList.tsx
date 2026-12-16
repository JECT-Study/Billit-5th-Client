import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import {
  formatExpenseKrwAmount,
  formatExpenseMemberName,
  formatExpenseShareCaption,
} from '@/features/expense/detail/expenseDetailDisplay';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { CaretDownMdIcon, CaretUpMdIcon } from '@/shared/ui/icons';
import { ProfileAvatar } from '@/shared/ui/ProfileAvatar';
import { Text } from '@/shared/ui/Text';
import { SHADOW } from '@/theme/theme.generated';

type ExpenseShareListProps = {
  expense: Pick<
    ExpenseDetail,
    'name' | 'currency' | 'splitType' | 'items' | 'shares'
  >;
  participants: Participant[];
  currentMemberId: string | null;
};

export function ExpenseShareList({
  expense,
  participants,
  currentMemberId,
}: ExpenseShareListProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const CaretIcon = isExpanded ? CaretUpMdIcon : CaretDownMdIcon;
  const participantById = new Map(
    participants.map((person) => [person.tripMemberId, person]),
  );

  function handleToggle() {
    setIsExpanded((current) => !current);
  }

  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="개인별 정산금액"
        accessibilityState={{ expanded: isExpanded }}
        onPress={handleToggle}
        className="flex-row items-center justify-between"
      >
        <Text className="text-label-1 text-secondary font-semibold">
          개인별 정산금액
        </Text>
        <CaretIcon />
      </Pressable>
      {isExpanded ? (
        <View className="mt-14">
          {expense.shares.map((share) => (
            <View
              key={share.tripMemberId}
              className="border-gray-2 flex-row items-center justify-between border-b px-4 py-8"
            >
              <View className="flex-1 flex-row items-center gap-6 py-2 pr-10">
                <ProfileAvatar
                  imageUrl={
                    participantById.get(share.tripMemberId)?.profileImageUrl
                  }
                  size={32}
                  boxShadow={SHADOW['inner-glow']}
                />
                <View className="flex-1 gap-2">
                  <Text
                    numberOfLines={1}
                    className="text-label-1 text-gray-7 font-semibold"
                  >
                    {formatExpenseMemberName(
                      participants,
                      share.tripMemberId,
                      currentMemberId,
                    )}
                  </Text>
                  <Text
                    numberOfLines={1}
                    className="text-caption-1 text-placeholder font-semibold"
                  >
                    {formatExpenseShareCaption(expense, share.tripMemberId)}
                  </Text>
                </View>
              </View>
              <View className="items-end gap-2">
                <Text className="text-body-1 text-primary font-semibold">
                  {formatExpenseAmount(share.amount, expense.currency)}
                </Text>
                <Text className="text-caption-1 text-strong font-semibold">
                  {formatExpenseKrwAmount(share.amountKrw)}
                </Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

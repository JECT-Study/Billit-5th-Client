import { View } from 'react-native';

import {
  formatExpenseAmount,
  formatKrwAmount,
} from '@/features/expense/creation/expenseDisplay';
import { formatExpenseMemberName } from '@/features/expense/detail/expenseDetailDisplay';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import {
  calculateRequestShares,
  formatRequestShareCaption,
} from '@/features/expense/shared/expenseRequestShares';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { UserFillIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  request: ExpenseRequest;
  participants: Participant[];
  currentMemberId: string | null;
};

export function ExpenseReviewShareList({
  request,
  participants,
  currentMemberId,
}: Props) {
  const shares = calculateRequestShares(request);

  return (
    <View className="gap-4">
      {shares.map((share) => {
        const caption = formatRequestShareCaption(request, share.id);
        return (
          <View
            key={share.id}
            className="border-gray-2 h-[59px] flex-row items-center justify-between border-b px-4"
          >
            <View className="flex-1 flex-row items-center gap-6">
              <View className="bg-gray-3 h-32 w-32 items-center justify-center rounded-full">
                <UserFillIcon size={16} color={COLORS.white} />
              </View>
              <View className="flex-1">
                <Text
                  className="text-label-1 text-gray-7 font-semibold"
                  numberOfLines={1}
                >
                  {formatExpenseMemberName(
                    participants,
                    share.id,
                    currentMemberId,
                  )}
                </Text>
                {caption ? (
                  <Text className="text-caption-1 text-muted" numberOfLines={1}>
                    {caption}
                  </Text>
                ) : null}
              </View>
            </View>
            <View className="ml-8 items-end">
              <Text className="text-body-1 text-strong font-semibold">
                {formatExpenseAmount(share.amount, request.currency)}
              </Text>
              <Text className="text-caption-1 text-strong font-semibold">
                {formatKrwAmount(share.amountKrw)}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

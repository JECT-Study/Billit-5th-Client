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
import { ProfileAvatar } from '@/shared/ui/ProfileAvatar';
import { Text } from '@/shared/ui/Text';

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
  const participantById = new Map(
    participants.map((person) => [person.tripMemberId, person]),
  );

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
              <ProfileAvatar
                imageUrl={participantById.get(share.id)?.profileImageUrl}
                size={32}
              />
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

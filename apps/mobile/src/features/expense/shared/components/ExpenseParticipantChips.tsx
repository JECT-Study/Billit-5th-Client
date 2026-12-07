import { View } from 'react-native';

import type { Participant } from '@/features/trip/tripDetailSchema';
import { Text } from '@/shared/ui/Text';

type Props = {
  participants: Participant[];
  selectedIds: string[];
  getName: (participant: Participant) => string;
};

export function ExpenseParticipantChips({
  participants,
  selectedIds,
  getName,
}: Props) {
  if (selectedIds.length === 0) return null;

  return (
    <View className="flex-row flex-wrap gap-x-6 gap-y-4">
      {participants
        .filter((participant) => selectedIds.includes(participant.tripMemberId))
        .map((participant) => (
          <View
            key={participant.tripMemberId}
            className="rounded-6 bg-sky-10 h-32 items-center justify-center px-8"
          >
            <Text className="text-caption-1 font-semibold text-sky-50">
              {getName(participant)}
            </Text>
          </View>
        ))}
    </View>
  );
}

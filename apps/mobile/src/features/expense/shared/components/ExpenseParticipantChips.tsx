import { View } from 'react-native';

import type { Participant } from '@/features/trip/tripDetailSchema';
import { Text } from '@/shared/ui/Text';

const TONE_CLASS_NAMES = {
  brand: { chip: 'bg-sky-10', label: 'text-sky-50' },
  neutral: { chip: 'bg-gray-1', label: 'text-secondary' },
};

type Props = {
  participants: Participant[];
  selectedIds: string[];
  getName: (participant: Participant) => string;
  tone?: keyof typeof TONE_CLASS_NAMES;
};

export function ExpenseParticipantChips({
  participants,
  selectedIds,
  getName,
  tone = 'brand',
}: Props) {
  const toneClassNames = TONE_CLASS_NAMES[tone];
  if (selectedIds.length === 0) return null;

  return (
    <View className="flex-row flex-wrap gap-x-6 gap-y-4">
      {participants
        .filter((participant) => selectedIds.includes(participant.tripMemberId))
        .map((participant) => (
          <View
            key={participant.tripMemberId}
            className={`rounded-6 h-32 items-center justify-center px-8 ${toneClassNames.chip}`}
          >
            <Text
              className={`text-caption-1 font-semibold ${toneClassNames.label}`}
            >
              {getName(participant)}
            </Text>
          </View>
        ))}
    </View>
  );
}

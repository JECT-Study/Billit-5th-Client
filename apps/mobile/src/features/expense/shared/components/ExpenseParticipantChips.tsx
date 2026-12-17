import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { Participant } from '@/features/trip/tripDetailSchema';
import { Text } from '@/shared/ui/Text';

const TONE_CLASS_NAMES = {
  brand: { chip: 'bg-sky-10', label: 'text-sky-50' },
  neutral: { chip: 'bg-gray-1', label: 'text-secondary' },
  onCard: { chip: 'bg-white', label: 'text-sky-70' },
};

type Props = {
  participants: Participant[];
  selectedIds: string[];
  getName: (participant: Participant) => string;
  tone?: keyof typeof TONE_CLASS_NAMES;
  animateChanges?: boolean;
};

export function ExpenseParticipantChips({
  participants,
  selectedIds,
  getName,
  tone = 'brand',
  animateChanges = false,
}: Props) {
  const toneClassNames = TONE_CLASS_NAMES[tone];
  if (selectedIds.length === 0) return null;

  return (
    <View className="flex-row flex-wrap gap-x-6 gap-y-4">
      {participants
        .filter((participant) => selectedIds.includes(participant.tripMemberId))
        .map((participant) => {
          const label = (
            <Text
              className={`text-caption-1 font-semibold ${toneClassNames.label}`}
            >
              {getName(participant)}
            </Text>
          );
          const className = `rounded-6 h-32 items-center justify-center px-8 ${toneClassNames.chip}`;

          return animateChanges ? (
            <Animated.View
              key={participant.tripMemberId}
              className={className}
              entering={FadeIn.duration(200)}
            >
              {label}
            </Animated.View>
          ) : (
            <View key={participant.tripMemberId} className={className}>
              {label}
            </View>
          );
        })}
    </View>
  );
}

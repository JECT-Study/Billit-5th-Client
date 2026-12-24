import { Pressable } from 'react-native';

import type {
  SettlementParticipantItem,
  SettlementParticipantKind,
} from '@/features/settlement/detail/settlementDetail';
import { CaretRightMdIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';

const LABEL_COLORS: Record<SettlementParticipantKind, string> = {
  me: 'text-sky-80',
  member: 'text-gray-7',
  deleted: 'text-gray-4',
};

type SettlementParticipantRowProps = {
  participant: SettlementParticipantItem;
  onPress: (tripMemberId: string) => void;
};

export function SettlementParticipantRow({
  participant,
  onPress,
}: SettlementParticipantRowProps) {
  function handlePress() {
    onPress(participant.tripMemberId);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${participant.label} 정산서 보기`}
      onPress={handlePress}
      className="border-default flex-row items-center justify-between border-b p-10"
    >
      <Text
        numberOfLines={1}
        className={`text-label-1 shrink font-semibold ${LABEL_COLORS[participant.kind]}`}
      >
        {participant.label}
      </Text>
      <CaretRightMdIcon />
    </Pressable>
  );
}

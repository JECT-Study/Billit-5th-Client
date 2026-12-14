import { Pressable, View } from 'react-native';

import type { SettlementTransfer } from '@/features/settlement/settlementSchema';
import type { ReceiveCheckState } from '@/features/settlement/statement/settlementReceipt';
import { CheckIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

const BOX_STYLES: Record<ReceiveCheckState, string> = {
  received: 'bg-sky-40',
  receivable: 'border-[0.5px] border-sky-60',
  waiting: 'border-[0.5px] border-sky-60',
  disabled: 'border-[0.5px] border-gray-4',
};

const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 };

type ReceivedCheckProps = {
  transfer: SettlementTransfer;
  state: ReceiveCheckState;
  label?: string;
  onPress: (transfer: SettlementTransfer) => void;
};

export function ReceivedCheck({
  transfer,
  state,
  label = '받았어요',
  onPress,
}: ReceivedCheckProps) {
  const isPressable = state === 'receivable';

  function handlePress() {
    onPress(transfer);
  }

  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{
        checked: state === 'received',
        disabled: !isPressable,
      }}
      disabled={!isPressable}
      hitSlop={HIT_SLOP}
      onPress={handlePress}
      className="flex-row items-center gap-6 self-start px-4 py-6"
    >
      <View
        className={`h-12 w-12 items-center justify-center overflow-hidden rounded-[2px] ${BOX_STYLES[state]}`}
      >
        {state === 'received' ? (
          <CheckIcon size={12} color={COLORS.white} />
        ) : null}
      </View>
      <Text
        className={`text-caption-1 font-semibold ${state === 'disabled' ? 'text-placeholder' : 'text-sky-60'}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}

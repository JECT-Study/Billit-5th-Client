import type { ReactNode } from 'react';
import { View } from 'react-native';

import { CaretRightSmIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type TransferCardProps = {
  senderLabel: string;
  receiverLabel: string;
  amountLabel: string;
  isReceived?: boolean;
  badge?: ReactNode;
  footer?: ReactNode;
};

export function TransferCard({
  senderLabel,
  receiverLabel,
  amountLabel,
  isReceived = false,
  badge,
  footer,
}: TransferCardProps) {
  return (
    <View
      className={`rounded-8 gap-6 px-4 py-6 ${
        isReceived ? 'border-sky-20 border bg-white' : 'bg-sky-10'
      }`}
    >
      {badge ? <View className="items-end">{badge}</View> : null}
      <View className="flex-row items-center justify-between gap-8 p-4">
        <View className="shrink flex-row items-center gap-6">
          <Text
            numberOfLines={1}
            className="text-label-1 text-strong shrink font-semibold"
          >
            {senderLabel}
          </Text>
          <CaretRightSmIcon color={COLORS.black} />
          <Text
            numberOfLines={1}
            className="text-label-1 text-strong shrink font-semibold"
          >
            {receiverLabel}
          </Text>
        </View>
        <Text className="text-body-1 text-strong font-semibold">
          {amountLabel}
        </Text>
      </View>
      {footer}
    </View>
  );
}

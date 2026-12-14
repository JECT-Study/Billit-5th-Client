import { View } from 'react-native';

import { CheckIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

export type SelectionChipTone =
  | 'dark'
  | 'disabled'
  | 'checked'
  | 'stroke'
  | 'white'
  | 'solid'
  | 'light'
  | 'subtle'
  | 'muted'
  | 'badge';

type SelectionChipProps = {
  label: string;
  tone: SelectionChipTone;
};

const TONE_STYLES: Record<
  SelectionChipTone,
  { containerClassName: string; labelClassName: string }
> = {
  dark: {
    containerClassName: 'h-32 px-8 bg-gray-8',
    labelClassName: 'text-caption-1 text-gray-1 font-semibold',
  },
  disabled: {
    containerClassName: 'h-32 px-10 bg-gray-2',
    labelClassName: 'text-caption-1 text-gray-5 font-semibold',
  },
  checked: {
    containerClassName: 'h-28 pl-10 pr-4 bg-sky-40',
    labelClassName: 'text-caption-2 -mr-2 text-black font-semibold',
  },
  stroke: {
    containerClassName: 'h-28 px-10 border border-sky-60 bg-white',
    labelClassName: 'text-caption-2 text-sky-60 font-semibold',
  },
  white: {
    containerClassName: 'h-26 px-10 bg-white',
    labelClassName: 'text-caption-2 text-gray-6 font-semibold',
  },
  solid: {
    containerClassName: 'h-[22px] px-8 bg-sky-50',
    labelClassName: 'text-caption-2 text-white font-semibold',
  },
  light: {
    containerClassName: 'h-[22px] px-8 bg-sky-10',
    labelClassName: 'text-caption-1 text-sky-50 font-semibold',
  },
  subtle: {
    containerClassName: 'h-[22px] px-8 bg-gray-1',
    labelClassName: 'text-caption-1 text-gray-6 font-semibold',
  },
  muted: {
    containerClassName: 'h-[22px] px-10 bg-gray-2',
    labelClassName: 'text-caption-1 text-gray-5 font-semibold',
  },
  badge: {
    containerClassName: 'h-[22px] px-8 bg-sky-50',
    labelClassName: 'text-caption-1 text-white font-medium',
  },
};

export function SelectionChip({ label, tone }: SelectionChipProps) {
  const toneStyle = TONE_STYLES[tone];

  return (
    <View
      className={`rounded-6 flex-row items-center justify-center ${toneStyle.containerClassName}`}
    >
      <Text className={toneStyle.labelClassName}>{label}</Text>
      {tone === 'checked' ? (
        <CheckIcon size={24} color={COLORS['gray-8']} />
      ) : null}
    </View>
  );
}

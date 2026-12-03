import { View } from 'react-native';

import { CheckIcon } from '@/shared/ui/icons';
import { COLORS } from '@/theme/theme.generated';

type CheckboxProps = {
  isChecked: boolean;
};

// 표시만 담당한다. 누르기와 접근성 상태는 감싸는 행(Pressable)에서 다룬다.
// Figma: Selection / Check (2260:17456) default, selected
export function Checkbox({ isChecked }: CheckboxProps) {
  return (
    <View
      className={`rounded-4 h-24 w-24 items-center justify-center ${
        isChecked ? 'bg-sky-40' : 'bg-gray-2'
      }`}
    >
      {isChecked && <CheckIcon size={24} color={COLORS.white} />}
    </View>
  );
}

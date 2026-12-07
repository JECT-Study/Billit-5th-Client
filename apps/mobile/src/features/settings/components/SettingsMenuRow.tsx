import type { ComponentType } from 'react';
import { Pressable, View } from 'react-native';

import { CaretRightSmIcon, type IconProps } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';

type SettingsMenuRowProps = {
  label: string;
  icon: ComponentType<IconProps>;
  onPress: () => void;
  isDisabled?: boolean;
};

export function SettingsMenuRow({
  label,
  icon: Icon,
  onPress,
  isDisabled = false,
}: SettingsMenuRowProps) {
  function handlePress() {
    onPress();
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled }}
      // 요청 중에는 눌러도 onPress가 호출되지 않는다
      disabled={isDisabled}
      onPress={handlePress}
      className="h-48 flex-row items-center gap-6"
    >
      <Icon />
      <View className="pr-18 flex-1 flex-row items-center justify-between pl-6">
        <Text className="text-gray-8 text-body-2 font-medium">{label}</Text>
        <CaretRightSmIcon />
      </View>
    </Pressable>
  );
}

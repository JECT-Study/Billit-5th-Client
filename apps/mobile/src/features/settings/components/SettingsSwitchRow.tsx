import type { ComponentType } from 'react';
import { Pressable, View } from 'react-native';

import type { IconProps } from '@/shared/ui/icons';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Switch } from '@/shared/ui/Switch';
import { Text } from '@/shared/ui/Text';

type SettingsSwitchRowProps = {
  label: string;
  icon: ComponentType<IconProps>;
  // 아직 값을 모르면 undefined
  isOn: boolean | undefined;
  onChange: (isOn: boolean) => void;
};

export function SettingsSwitchRow({
  label,
  icon: Icon,
  isOn,
  onChange,
}: SettingsSwitchRowProps) {
  const isUnknown = isOn === undefined;

  function handlePress() {
    if (!isUnknown) onChange(!isOn);
  }

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={
        isUnknown ? { disabled: true, busy: true } : { checked: isOn }
      }
      disabled={isUnknown}
      onPress={handlePress}
      className="h-48 flex-row items-center gap-6"
    >
      <Icon />
      <View className="pr-18 flex-1 flex-row items-center justify-between pl-6">
        <Text className="text-gray-8 text-body-2 font-medium">{label}</Text>
        {isUnknown ? (
          <Skeleton className="h-28 w-[64px] rounded-full" />
        ) : (
          <Switch isOn={isOn} />
        )}
      </View>
    </Pressable>
  );
}

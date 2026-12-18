import { Pressable } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';
import { Switch } from '@/shared/ui/Switch';
import { Text } from '@/shared/ui/Text';

type OptionalConsentRowProps = {
  title: string;
  // 아직 값을 모르면 undefined
  isOn: boolean | undefined;
  isSaving: boolean;
  onChange: (isOn: boolean) => void;
};

export function OptionalConsentRow({
  title,
  isOn,
  isSaving,
  onChange,
}: OptionalConsentRowProps) {
  const isUnknown = isOn === undefined;
  const isDisabled = isUnknown || isSaving;

  function handlePress() {
    if (!isDisabled) onChange(!isOn);
  }

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      accessibilityState={
        isUnknown
          ? { disabled: true, busy: true }
          : { checked: isOn, disabled: isSaving, busy: isSaving }
      }
      disabled={isDisabled}
      onPress={handlePress}
      className="h-48 flex-row items-center justify-between px-6"
    >
      <Text className="text-gray-8 text-body-2 font-medium">{title}</Text>
      {isUnknown ? (
        <Skeleton className="h-28 w-[64px] rounded-full" />
      ) : (
        <Switch isOn={isOn} />
      )}
    </Pressable>
  );
}

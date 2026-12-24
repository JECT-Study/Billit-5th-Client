import { Pressable, View } from 'react-native';

import { Checkbox } from '@/shared/ui/Checkbox';
import { Text } from '@/shared/ui/Text';

type Props = {
  allSelected: boolean;
  disabled: boolean;
  onToggleAll: () => void;
};

export function SettlementSelectionHeader({
  allSelected,
  disabled,
  onToggleAll,
}: Props) {
  const handleToggleAll = onToggleAll;
  return (
    <View className="flex-row items-center justify-between px-24 pb-6 pt-32">
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel="전체 선택"
        accessibilityState={{ checked: allSelected, disabled }}
        disabled={disabled}
        onPress={handleToggleAll}
        className="flex-row items-center gap-10"
      >
        <Checkbox isChecked={allSelected} />
        <Text className="text-body-1 text-primary font-medium">전체 선택</Text>
      </Pressable>
    </View>
  );
}

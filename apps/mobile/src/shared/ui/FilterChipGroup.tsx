import { Pressable, View } from 'react-native';

import { Text } from '@/shared/ui/Text';

export type FilterChipOption<T> = {
  label: string;
  value: T;
};

export type FilterChipSize = 'large' | 'compact';

type FilterChipGroupProps<T> = {
  options: readonly FilterChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: FilterChipSize;
};

const SIZE_CLASS_NAMES: Record<
  FilterChipSize,
  { container: string; label: string }
> = {
  large: { container: 'px-14 py-8', label: 'font-medium' },
  compact: { container: 'px-10 py-6', label: 'font-semibold' },
};

export function FilterChipGroup<T>({
  options,
  value,
  onChange,
  size = 'large',
}: FilterChipGroupProps<T>) {
  const sizeClassNames = SIZE_CLASS_NAMES[size];

  return (
    <View className="flex-row gap-6">
      {options.map((option) => {
        const isSelected = option.value === value;

        function handlePress() {
          onChange(option.value);
        }

        return (
          <Pressable
            key={option.label}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            onPress={handlePress}
            className={`rounded-60 ${sizeClassNames.container} ${isSelected ? 'bg-gray-8' : 'bg-gray-1'}`}
          >
            <Text
              className={`text-label-1 ${sizeClassNames.label} ${isSelected ? 'text-white' : 'text-gray-6'}`}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

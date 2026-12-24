import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/shared/ui/Text';

type SettingsMenuSectionProps = {
  title: string;
  children: ReactNode;
};

export function SettingsMenuSection({
  title,
  children,
}: SettingsMenuSectionProps) {
  return (
    <View className="gap-6">
      <Text
        accessibilityRole="header"
        className="text-gray-6 text-caption-1 font-semibold"
      >
        {title}
      </Text>
      <View>{children}</View>
    </View>
  );
}

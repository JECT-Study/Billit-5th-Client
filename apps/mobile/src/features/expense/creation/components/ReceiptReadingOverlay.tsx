import { ActivityIndicator, View } from 'react-native';

import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

export function ReceiptReadingOverlay() {
  return (
    <View
      accessibilityViewIsModal
      accessibilityLiveRegion="polite"
      className="absolute inset-0 items-center justify-center gap-12 bg-black/60"
    >
      <ActivityIndicator color={COLORS.white} />
      <Text className="text-body-2 font-medium text-white">
        영수증을 읽고 있어요
      </Text>
    </View>
  );
}

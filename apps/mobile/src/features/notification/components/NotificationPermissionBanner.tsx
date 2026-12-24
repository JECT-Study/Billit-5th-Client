import { Pressable, View } from 'react-native';

import { useNotificationTurnedOff } from '@/features/notification/hooks/useNotificationTurnedOff';
import { openNotificationSettings } from '@/lib/notificationSettings';
import { InfoIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

export function NotificationPermissionBanner() {
  const isTurnedOff = useNotificationTurnedOff();

  function handlePressSettings() {
    void openNotificationSettings();
  }

  if (!isTurnedOff) return null;

  return (
    <View className="bg-red-error-background pr-30 h-[44px] flex-row items-center justify-between pl-14">
      <View className="shrink flex-row items-center gap-8">
        <InfoIcon size={24} color={COLORS['red-alert-dark']} />
        <Text className="text-red-alert-dark text-label-1 shrink font-semibold">
          기기 알림이 꺼져 있어요!
        </Text>
      </View>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel="설정으로 이동"
        hitSlop={12}
        onPress={handlePressSettings}
      >
        <Text className="text-gray-8 text-label-1 font-semibold underline">
          설정으로 이동
        </Text>
      </Pressable>
    </View>
  );
}

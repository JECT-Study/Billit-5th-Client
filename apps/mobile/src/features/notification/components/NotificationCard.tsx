import { Pressable, View } from 'react-native';

import {
  formatNotificationTime,
  NOTIFICATION_TYPE_LABELS,
} from '@/features/notification/notificationDisplay';
import type { Notification } from '@/features/notification/notificationSchema';
import { Text } from '@/shared/ui/Text';

type NotificationCardProps = {
  notification: Notification;
  now: number;
  onPress: (notification: Notification) => void;
};

export function NotificationCard({
  notification,
  now,
  onPress,
}: NotificationCardProps) {
  const { type, message, isRead, createdAt } = notification;
  const label = NOTIFICATION_TYPE_LABELS[type];
  const time = formatNotificationTime(createdAt, now);
  const readLabel = isRead ? '읽음' : '읽지 않음';

  function handlePress() {
    onPress(notification);
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${readLabel}, ${label}, ${message}, ${time}`}
      onPress={handlePress}
      className="rounded-12 bg-white px-14 pb-14 pt-8"
    >
      {/* 읽음으로 바뀌어도 카드 높이와 글자 위치가 그대로이도록 dot 자리를 남긴다. */}
      <View className="h-10 items-end">
        {isRead ? null : (
          <View className="bg-red-alert-dark h-10 w-10 rounded-full" />
        )}
      </View>
      <View className="gap-4">
        <View className="flex-row items-center justify-between pr-6">
          <Text className="text-caption-2 text-gray-6 font-normal">
            {label}
          </Text>
          <Text className="text-caption-2 text-gray-6 font-normal">{time}</Text>
        </View>
        <Text className="text-body-1 font-medium text-black">{message}</Text>
      </View>
    </Pressable>
  );
}

import { Pressable, View } from 'react-native';

import { BellIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

const MAX_BADGE_COUNT = 99;

type LogoHeaderProps = {
  unreadCount?: number;
  onPressNotification: () => void;
};

export function LogoHeader({
  unreadCount = 0,
  onPressNotification,
}: LogoHeaderProps) {
  const hasUnread = unreadCount > 0;

  function handlePressNotification() {
    onPressNotification();
  }

  return (
    // 종 아이콘(24)이 오른쪽 24에 오도록 누르는 영역 44 + 오른쪽 여백 14
    <View className="h-48 flex-row items-center justify-between pl-24 pr-14">
      {/* 헤더용 로고 에셋이 아직 없어 텍스트로 표시 */}
      <Text
        accessibilityRole="header"
        className="text-heading-2 font-semibold text-black"
      >
        Billit
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          hasUnread ? `알림, 읽지 않은 알림 ${unreadCount}개` : '알림'
        }
        onPress={handlePressNotification}
        className="h-48 w-[44px] items-center justify-center"
      >
        <View className="h-24 w-24">
          <BellIcon size={24} color={COLORS['gray-6']} />
          {hasUnread ? (
            <View className="bg-red-alert-dark absolute right-[-3px] top-[-1px] h-12 min-w-12 max-w-[25.5px] items-center justify-center rounded-full px-[3px]">
              <Text
                allowFontScaling={false}
                numberOfLines={1}
                className="text-[8.25px] font-semibold leading-[10.5px] tracking-[0.26px] text-white"
              >
                {unreadCount > MAX_BADGE_COUNT
                  ? `${MAX_BADGE_COUNT}+`
                  : unreadCount}
              </Text>
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

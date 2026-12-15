import { Pressable, View } from 'react-native';

import { BellIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type LogoHeaderProps = {
  onPressNotification: () => void;
};

export function LogoHeader({ onPressNotification }: LogoHeaderProps) {
  function handlePressNotification() {
    onPressNotification();
  }

  return (
    // 종 아이콘(22)이 오른쪽 24에 오도록 누르는 영역 44 + 오른쪽 여백 13
    <View className="h-48 flex-row items-center justify-between pl-24 pr-[13px]">
      {/* 헤더용 로고 에셋이 아직 없어 텍스트로 표시 */}
      <Text
        accessibilityRole="header"
        className="text-heading-2 font-semibold text-black"
      >
        Billit
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="알림"
        onPress={handlePressNotification}
        className="h-48 w-[44px] items-center justify-center"
      >
        <BellIcon size={22} color={COLORS['gray-6']} />
      </Pressable>
    </View>
  );
}

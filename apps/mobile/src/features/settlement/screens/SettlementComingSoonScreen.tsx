import { router } from 'expo-router';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';

type SettlementComingSoonScreenProps = {
  title: string;
};

// TODO: 정산서 상세·참여자별 정산서 화면이 생기면 교체한다.
export function SettlementComingSoonScreen({
  title,
}: SettlementComingSoonScreenProps) {
  function handlePressBack() {
    if (router.canGoBack()) router.back();
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title={title} onPressBack={handlePressBack} />
      <View className="flex-1 items-center justify-center">
        <Text className="text-label-1 text-primary font-medium">
          준비 중이에요.
        </Text>
      </View>
    </SafeAreaView>
  );
}

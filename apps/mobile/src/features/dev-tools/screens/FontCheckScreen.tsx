import { Redirect } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/shared/ui/Text';

const SAMPLE = ['옼', '뷁', '왜', '가'] as const;
const WEIGHTS = ['font-normal', 'font-medium', 'font-semibold', 'font-bold'];
const SIZES = ['text-body-1', 'text-title-3', 'text-display-2'];

export function FontCheckScreen() {
  if (!__DEV__) {
    return <Redirect href="/" />;
  }

  return (
    <SafeAreaView className="bg-surface-default flex-1">
      <ScrollView contentContainerClassName="gap-24 p-20">
        <Text className="text-label-1 text-secondary">
          옼은 Noto Sans KR에서, 뷁·왜·가는 SUIT에서 온 글자입니다. 글자
          박스(하늘색)의 높이와 가이드선 기준 위치가 같아야 합니다.
        </Text>
        {WEIGHTS.map((weight) => (
          <View key={weight} className="gap-12">
            <Text className="text-label-2 text-muted font-bold">{weight}</Text>
            {SIZES.map((size) => (
              <View key={size}>
                <View className="bg-status-required absolute inset-x-0 top-1/2 h-[1px]" />
                <Text className={`${weight} ${size} text-primary`}>
                  {SAMPLE.map((char) => (
                    <Text key={char} className={`${weight} ${size} bg-sky-20`}>
                      {char}
                    </Text>
                  ))}
                  {` ${SAMPLE.join('')}`}
                </Text>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

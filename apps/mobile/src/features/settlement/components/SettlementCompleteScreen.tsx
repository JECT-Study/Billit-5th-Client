import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SettlementCompleteCelebration } from '@/features/settlement/components/SettlementCompleteCelebration';
import { Button } from '@/shared/ui/Button';
import { CompletionGlow } from '@/shared/ui/CompletionGlow';
import { GradientText } from '@/shared/ui/GradientText';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  onPressStatement: () => void;
  onPressTrip: () => void;
};

export function SettlementCompleteScreen({
  onPressStatement,
  onPressTrip,
}: Props) {
  const handlePressStatement = onPressStatement;
  const handlePressTrip = onPressTrip;
  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <CompletionGlow />
      <NavigationHeader title="정산 확정" onPressBack={handlePressTrip} />
      <View className="px-24 pt-32">
        <GradientText
          text="새로운 정산서가 발행되었어요."
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
        />
      </View>
      <View className="flex-1" />
      <View className="px-24 pb-8 pt-8">
        <Text className="text-label-1 text-brand-accent mb-28 text-center font-semibold">
          {
            '정산서 내에 있는 결제 내역 수정을 원하시는 경우\n정산을 취소하고 다시 시작해주세요'
          }
        </Text>
        <View className="flex-row gap-12">
          <Button
            label="내 정산서 확인하기"
            variant="light"
            size="compact"
            onPress={handlePressStatement}
            className="flex-1"
          />
          <Button
            label="여행방으로 이동"
            size="compact"
            onPress={handlePressTrip}
            className="flex-1"
          />
        </View>
      </View>
      <SettlementCompleteCelebration />
    </SafeAreaView>
  );
}

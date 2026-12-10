import { View } from 'react-native';

import { formatTripDateRange } from '@/features/trip/list/tripListDisplay';
import { GradientText } from '@/shared/ui/GradientText';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type ExchangeRateTripHeadingProps = {
  name: string;
  startDate: string;
  endDate: string;
};

export function ExchangeRateTripHeading({
  name,
  startDate,
  endDate,
}: ExchangeRateTripHeadingProps) {
  return (
    <View className="gap-6 px-4 pb-8 pt-[33px]">
      <GradientText
        text={name}
        size="heading-1"
        family="suit-semibold"
        className="text-heading-1 font-semibold"
        startColor={COLORS['gray-8']}
        endColor={COLORS['teal-gradient-end']}
        accessibilityRole="header"
      />
      <Text className="text-caption-1 text-gray-6 font-semibold">
        {formatTripDateRange(startDate, endDate)}
      </Text>
    </View>
  );
}

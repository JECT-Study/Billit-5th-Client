import { View } from 'react-native';

import CoinBagSvg from '@/assets/images/trip/coin-bag.svg';
import { TripCardPattern } from '@/features/trip/list/components/TripCardPattern';
import type { TripListItem } from '@/features/trip/list/tripListSchema';
import {
  formatTripDateRange,
  formatTripSpentAmount,
} from '@/features/trip/list/tripListDisplay';
import { Text } from '@/shared/ui/Text';
import { SHADOW } from '@/theme/theme.generated';

type TripFeaturedCardProps = {
  trip: TripListItem;
  patternIndex: number;
};

// Figma: 여행 목록 상단 진행중 여행 카드 (3227:83947)
// 뒤에 겹치는 카드 레이어와 넘기는 동작은 TripCardStack이 맡는다.
export function TripFeaturedCard({
  trip,
  patternIndex,
}: TripFeaturedCardProps) {
  return (
    <View
      className="rounded-24 h-[172px] w-full overflow-hidden bg-sky-50"
      style={{ boxShadow: SHADOW['inner-glow'] }}
    >
      <TripCardPattern index={patternIndex} />

      <View className="absolute left-[22px] top-[18px] gap-8">
        <View className="w-[283px] gap-4">
          <Text
            numberOfLines={1}
            className="text-heading-1 font-semibold text-white"
          >
            {trip.name}
          </Text>
          <Text className="text-caption-1 text-gray-2 font-semibold">
            {formatTripDateRange(trip.startDate, trip.endDate)}
          </Text>
        </View>
        <View className="bg-gray-1 rounded-r-6 h-[4px] w-[46px]" />
      </View>

      <View className="absolute left-[22px] top-[132px] flex-row items-center gap-4">
        <CoinBagSvg width={20} height={20} />
        <Text className="text-caption-1 text-black">
          {formatTripSpentAmount(trip.myShareAmountKrw)}
        </Text>
      </View>
    </View>
  );
}

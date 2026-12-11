import { View } from 'react-native';

import { TripRowSkeleton } from '@/features/trip/list/components/TripRowSkeleton';
import { Skeleton } from '@/shared/ui/Skeleton';

const ROW_KEYS = ['row-1', 'row-2', 'row-3', 'row-4'] as const;

// 환율 관리의 여행 목록을 처음 불러오는 동안: 머리말과 여행 행 자리
export function ExchangeRateTripListSkeleton() {
  return (
    <View
      accessibilityLabel="여행 목록을 불러오는 중"
      accessibilityRole="progressbar"
      className="gap-10 px-24"
    >
      <View className="pt-30">
        <Skeleton className="rounded-6 my-[2px] h-[12px] w-[80px]" />
      </View>
      {ROW_KEYS.map((key) => (
        <TripRowSkeleton key={key} />
      ))}
    </View>
  );
}

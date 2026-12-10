import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const DOT_KEYS = ['first', 'second', 'third'] as const;

// 진행중 여행 카드 자리 (TripCardStack과 같은 여백, 카드 327x172, 점 3개)
export function TripCardSkeleton() {
  return (
    <View>
      <View className="py-[14px]">
        <Skeleton className="rounded-24 h-[172px] w-full" />
      </View>
      <View className="mt-[3px] flex-row items-center justify-center gap-6">
        {DOT_KEYS.map((key) => (
          <Skeleton key={key} className="rounded-100 h-6 w-6" />
        ))}
      </View>
    </View>
  );
}

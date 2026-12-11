import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

// 여행 목록 행 자리 (TripListItem과 같은 높이 112: 패딩 12, 제목+날짜 44, 막대 4, 금액 14)
export function TripListItemSkeleton() {
  return (
    <View className="gap-8 px-10 py-12">
      <View className="gap-[18px]">
        <View className="flex-row items-start justify-between">
          <View className="gap-4">
            <Skeleton className="rounded-6 my-[2px] h-[20px] w-[134px]" />
            <Skeleton className="rounded-6 my-[2px] h-[12px] w-[150px]" />
          </View>
          <Skeleton className="rounded-6 h-[22px] w-[46px]" />
        </View>
        <Skeleton className="rounded-r-6 h-[4px] w-full" />
      </View>
      <View className="items-end">
        <Skeleton className="rounded-6 my-[2px] h-[10px] w-[78px]" />
      </View>
    </View>
  );
}

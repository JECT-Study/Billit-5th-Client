import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

// 여행명 + 기간 한 줄 (TripManageRow, 환율 관리의 여행 행과 같은 높이: 여행명 body-2 22, 기간 caption-2 14)
export function TripRowSkeleton() {
  return (
    <View className="border-default pr-18 flex-row items-center justify-between border-b py-12 pl-6">
      <View className="flex-1 pr-12">
        <Skeleton className="rounded-6 my-[4px] h-[14px] w-[140px]" />
        <Skeleton className="rounded-6 my-[2px] h-[10px] w-[110px]" />
      </View>
    </View>
  );
}

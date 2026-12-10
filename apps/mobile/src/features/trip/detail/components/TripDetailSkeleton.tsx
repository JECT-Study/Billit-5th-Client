import { View } from 'react-native';

import { ExpenseListSkeleton } from '@/features/expense/list/components/ExpenseListSkeleton';
import { Skeleton } from '@/shared/ui/Skeleton';

// 여행방 상세를 처음 불러오는 동안: 제목, 누적 정산금 카드, 탭, 필터, 지출 목록 자리
export function TripDetailSkeleton() {
  return (
    <View className="pt-18 px-24">
      <View className="gap-4">
        <Skeleton className="rounded-6 h-[32px] w-[220px]" />
        <Skeleton className="rounded-6 h-[16px] w-[150px]" />
      </View>
      <Skeleton className="rounded-12 mt-18 h-[66px] w-full" />
      <View className="mt-20 flex-row">
        <View className="border-gray-2 flex-1 border-b px-10 py-6">
          <Skeleton className="rounded-6 mx-auto h-[20px] w-[56px]" />
        </View>
        <View className="border-gray-2 flex-1 border-b px-10 py-6">
          <Skeleton className="rounded-6 mx-auto h-[20px] w-[56px]" />
        </View>
      </View>
      <View className="mt-18 flex-row gap-8">
        <Skeleton className="rounded-8 h-[46px] flex-1" />
        <Skeleton className="rounded-8 h-[46px] w-[126px]" />
      </View>
      <View className="mt-12">
        <ExpenseListSkeleton />
      </View>
    </View>
  );
}

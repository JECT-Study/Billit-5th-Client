import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

// 지출 이름 + 금액 한 줄 (ExpenseRow와 같은 높이)
export function ExpenseRowSkeleton() {
  return (
    <View className="border-gray-2 h-[45px] flex-row items-center justify-between border-b">
      <Skeleton className="rounded-6 h-[16px] w-[120px]" />
      <Skeleton className="rounded-6 h-[16px] w-[56px]" />
    </View>
  );
}

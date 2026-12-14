import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

export function SettlementStatementSkeleton() {
  return (
    <View className="gap-30">
      <View className="flex-row items-end justify-between">
        <View className="gap-6">
          <Skeleton className="rounded-6 h-[32px] w-[160px]" />
          <Skeleton className="rounded-6 h-[14px] w-[100px]" />
        </View>
        <Skeleton className="rounded-100 h-30 w-[64px]" />
      </View>
      <View className="gap-18">
        <Skeleton className="rounded-12 h-[110px] w-full" />
        <Skeleton className="rounded-12 h-[180px] w-full" />
        <Skeleton className="rounded-12 h-[140px] w-full" />
      </View>
    </View>
  );
}

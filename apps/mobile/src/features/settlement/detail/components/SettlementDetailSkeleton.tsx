import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const ROW_KEYS = ['row-1', 'row-2', 'row-3', 'row-4'] as const;

export function SettlementDetailSkeleton() {
  return (
    <View className="gap-[22px]">
      <Skeleton className="rounded-6 h-[32px] w-[140px]" />
      <View className="gap-8">
        <Skeleton className="rounded-12 h-[108px] w-full" />
        {ROW_KEYS.map((key) => (
          <View key={key} className="h-[45px] justify-center p-10">
            <Skeleton className="rounded-6 h-[16px] w-[96px]" />
          </View>
        ))}
      </View>
    </View>
  );
}

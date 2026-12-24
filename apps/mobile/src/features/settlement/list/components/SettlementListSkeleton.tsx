import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const GROUP_KEYS = ['group-1', 'group-2'] as const;
const ROW_KEYS = ['row-1', 'row-2'] as const;

export function SettlementRowSkeleton() {
  return (
    <View className="gap-4 py-10">
      <Skeleton className="rounded-6 h-14 w-40" />
      <View className="h-24 flex-row items-center justify-between">
        <Skeleton className="rounded-6 h-16 w-[120px]" />
        <Skeleton className="rounded-6 h-16 w-[56px]" />
      </View>
    </View>
  );
}

export function SettlementListSkeleton() {
  return (
    <View className="gap-12">
      {GROUP_KEYS.map((groupKey) => (
        <View
          key={groupKey}
          className="bg-light-gray rounded-12 px-18 gap-6 pb-2 pt-10"
        >
          <Skeleton className="rounded-6 h-14 w-[96px]" />
          <View>
            {ROW_KEYS.map((rowKey) => (
              <SettlementRowSkeleton key={rowKey} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

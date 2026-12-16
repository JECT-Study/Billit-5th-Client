import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

export function NotificationCardSkeleton() {
  return (
    <View className="rounded-12 pt-18 bg-white px-14 pb-14">
      <View className="flex-row items-center justify-between pr-6">
        <Skeleton className="rounded-6 h-14 w-[44px]" />
        <Skeleton className="rounded-6 w-30 h-14" />
      </View>
      <Skeleton className="rounded-6 mt-8 h-16 w-[220px]" />
    </View>
  );
}

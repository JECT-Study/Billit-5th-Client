import { View } from 'react-native';

import { ExpenseRowSkeleton } from '@/features/expense/list/components/ExpenseRowSkeleton';
import { Skeleton } from '@/shared/ui/Skeleton';

const GROUP_KEYS = ['group-1', 'group-2'] as const;
const ROW_KEYS = ['row-1', 'row-2'] as const;

// ExpenseList와 같은 바깥 모양에 날짜 그룹 2개를 그린다
export function ExpenseListSkeleton() {
  return (
    <View className="bg-light-gray rounded-12 p-18 gap-24">
      {GROUP_KEYS.map((groupKey) => (
        <View key={groupKey} className="gap-6">
          <Skeleton className="rounded-6 h-[14px] w-[96px]" />
          <View className="gap-6">
            {ROW_KEYS.map((rowKey) => (
              <ExpenseRowSkeleton key={rowKey} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

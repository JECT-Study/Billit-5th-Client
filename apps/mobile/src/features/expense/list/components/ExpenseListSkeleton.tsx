import { View } from 'react-native';

import { ExpenseRowSkeleton } from '@/features/expense/list/components/ExpenseRowSkeleton';
import { Skeleton } from '@/shared/ui/Skeleton';

const GROUP_KEYS = ['group-1', 'group-2'] as const;
const ROW_KEYS = ['row-1', 'row-2'] as const;

// ExpenseList와 같은 날짜별 카드 2개를 그린다
export function ExpenseListSkeleton() {
  return (
    <View className="gap-12">
      {GROUP_KEYS.map((groupKey) => (
        <View
          key={groupKey}
          className="bg-light-gray rounded-12 px-18 gap-6 pb-2 pt-10"
        >
          <Skeleton className="rounded-6 h-[14px] w-[96px]" />
          <View>
            {ROW_KEYS.map((rowKey) => (
              <ExpenseRowSkeleton key={rowKey} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

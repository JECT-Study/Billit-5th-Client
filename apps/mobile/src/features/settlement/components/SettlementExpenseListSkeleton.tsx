import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const GROUP_KEYS = ['group-1', 'group-2'] as const;
const ROW_KEYS = ['row-1', 'row-2', 'row-3'] as const;

// 정산할 지출 목록을 처음 불러오는 동안: 전체 선택, 날짜 머리말(label-1 20), 56px 지출 행 자리
export function SettlementExpenseListSkeleton() {
  return (
    <View
      accessibilityLabel="지출 내역을 불러오는 중"
      accessibilityRole="progressbar"
    >
      <View className="flex-row items-center gap-10 px-24 pb-6 pt-32">
        <Skeleton className="rounded-4 h-24 w-24" />
        <Skeleton className="rounded-6 my-[4px] h-[16px] w-[64px]" />
      </View>
      {GROUP_KEYS.map((groupKey) => (
        <View key={groupKey}>
          <View className="pt-18 px-24 pb-6">
            <Skeleton className="rounded-6 my-[3px] h-[14px] w-[40px]" />
          </View>
          {ROW_KEYS.map((rowKey) => (
            <View
              key={rowKey}
              className="border-gray-3 h-[56px] flex-row items-center justify-between gap-12 border-b px-24"
            >
              <View className="flex-1 flex-row items-center gap-10">
                <Skeleton className="rounded-4 h-24 w-24" />
                <Skeleton className="rounded-6 h-[16px] w-[120px]" />
              </View>
              <Skeleton className="rounded-6 h-[16px] w-[72px]" />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

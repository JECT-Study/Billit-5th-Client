import type { ReactElement } from 'react';
import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const ROW_KEYS = ['row-1', 'row-2', 'row-3', 'row-4'] as const;

type ExchangeRateListSkeletonProps = {
  // 여행 정보를 이미 받았다면 실제 제목을 그대로 보여준다.
  header?: ReactElement;
};

// 환율 목록을 처음 불러오는 동안: 여행 제목과 환율 행 자리 (ExchangeRateList와 같은 여백)
export function ExchangeRateListSkeleton({
  header,
}: ExchangeRateListSkeletonProps) {
  return (
    <View className="gap-[22px] px-20">
      {header ?? (
        <View className="gap-6 px-4 pb-8 pt-[33px]">
          <Skeleton className="rounded-6 my-[4px] h-[22px] w-[180px]" />
          <Skeleton className="rounded-6 my-[2px] h-[12px] w-[140px]" />
        </View>
      )}
      <View
        accessibilityLabel="환율 목록을 불러오는 중"
        accessibilityRole="progressbar"
        className="gap-[22px]"
      >
        {ROW_KEYS.map((key) => (
          <View key={key} className="gap-6">
            <Skeleton className="rounded-6 my-[2px] h-[10px] w-[72px]" />
            <View className="flex-row items-center gap-14">
              <Skeleton className="rounded-4 h-24 w-24" />
              <View className="h-48 flex-1 flex-row items-center gap-12">
                <Skeleton className="rounded-6 h-[36px] flex-1" />
                <Skeleton className="rounded-6 h-[36px] flex-1" />
              </View>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

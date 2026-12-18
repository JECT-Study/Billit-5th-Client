import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const PAYMENT_KEYS = ['card', 'cash', 'travel-card'] as const;
const CHIP_KEYS = ['chip-1', 'chip-2', 'chip-3'] as const;

// 지출 수정 폼을 처음 불러오는 동안: 지출명, 총 금액, 지출수단, 정산 대상자, 결제자, 결제 일시, 환율 자리
// 분배 방식은 불러오기 전엔 알 수 없어 N분의 1 폼 모양으로 그린다.
export function ExpenseEditSkeleton() {
  return (
    <View
      accessibilityLabel="지출 내역을 불러오는 중"
      accessibilityRole="progressbar"
      className="px-24"
    >
      {/* 지출 폼(ExpenseForm)처럼 지출명은 mb-24, 총 금액은 pb-24, 나머지는 gap-24로 띄운다. */}
      <View className="mb-24 gap-10">
        <Skeleton className="rounded-6 my-[3px] h-[14px] w-[44px]" />
        <Skeleton className="rounded-12 h-48 w-full" />
      </View>
      <View className="gap-10 pb-24">
        <View className="h-28 flex-row items-center justify-between">
          <Skeleton className="rounded-6 h-[14px] w-[44px]" />
          <Skeleton className="rounded-24 h-28 w-[72px]" />
        </View>
        <Skeleton className="rounded-12 h-48 w-full" />
      </View>
      <View className="gap-24">
        <View className="mt-8 gap-14">
          <Skeleton className="rounded-6 my-[3px] h-[14px] w-[52px]" />
          <View className="flex-row gap-8">
            {PAYMENT_KEYS.map((key) => (
              <Skeleton key={key} className="rounded-8 h-[46px] flex-1" />
            ))}
          </View>
        </View>
        <View className="gap-10">
          <View className="h-30 flex-row items-center justify-between">
            <Skeleton className="rounded-6 h-[14px] w-[64px]" />
            <Skeleton className="rounded-6 h-[14px] w-[72px]" />
          </View>
          <View className="flex-row gap-x-6">
            {CHIP_KEYS.map((key) => (
              <Skeleton key={key} className="rounded-6 h-32 w-[56px]" />
            ))}
          </View>
        </View>
        <View className="h-30 flex-row items-center justify-between">
          <Skeleton className="rounded-6 h-[14px] w-[44px]" />
          <Skeleton className="rounded-6 h-[14px] w-[72px]" />
        </View>
        <View className="gap-10">
          <Skeleton className="rounded-6 my-[3px] h-[14px] w-[56px]" />
          <Skeleton className="rounded-8 h-[44px] w-full" />
        </View>
        <View className="gap-10">
          <Skeleton className="rounded-6 my-[3px] h-[14px] w-[32px]" />
          <Skeleton className="rounded-6 h-48 w-full" />
        </View>
      </View>
    </View>
  );
}

import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

const INFO_ROW_KEYS = ['payer', 'krw', 'method', 'rate', 'basis'] as const;
const SHARE_ROW_KEYS = ['share-1', 'share-2', 'share-3'] as const;

// 지출 상세를 처음 불러오는 동안: 지출명·날짜, 금액, 정보 카드, 개인별 정산금액 목록 자리
// 줄 높이는 실제 텍스트와 같게 두고(caption-1 16, heading-1 30, caption-2 14, label-1 20, body-1 24) 막대는 위아래 여백으로 맞춘다.
export function ExpenseDetailSkeleton() {
  return (
    <View
      accessibilityLabel="지출 내역을 불러오는 중"
      accessibilityRole="progressbar"
      className="px-24 pt-14"
    >
      <View className="flex-row items-center justify-between gap-12">
        <Skeleton className="rounded-6 my-[2px] h-[12px] w-[120px]" />
        <Skeleton className="rounded-6 my-[2px] h-[12px] w-[64px]" />
      </View>
      <View className="mt-2">
        <Skeleton className="rounded-6 my-[4px] h-[22px] w-[160px]" />
      </View>
      <View className="bg-sky-10 rounded-8 mt-12 gap-6 px-12 py-10">
        {INFO_ROW_KEYS.map((key) => (
          <View key={key} className="flex-row items-center justify-between">
            <Skeleton className="rounded-6 my-[2px] h-[10px] w-[44px]" />
            <Skeleton className="rounded-6 my-[2px] h-[10px] w-[96px]" />
          </View>
        ))}
      </View>
      <View className="mt-16 h-24 flex-row items-center justify-between">
        <Skeleton className="rounded-6 h-[14px] w-[88px]" />
        <Skeleton className="rounded-6 h-[14px] w-[14px]" />
      </View>
      <View className="mt-14">
        {SHARE_ROW_KEYS.map((key) => (
          <View
            key={key}
            className="border-gray-2 flex-row items-center justify-between border-b px-4 py-8"
          >
            <View className="flex-1 flex-row items-center gap-6 py-2 pr-10">
              <Skeleton className="h-32 w-32 rounded-full" />
              <View className="gap-2">
                <Skeleton className="rounded-6 my-[3px] h-[14px] w-[64px]" />
                <Skeleton className="rounded-6 my-[2px] h-[12px] w-[100px]" />
              </View>
            </View>
            <View className="items-end gap-2">
              <Skeleton className="rounded-6 my-[4px] h-[16px] w-[72px]" />
              <Skeleton className="rounded-6 my-[2px] h-[12px] w-[56px]" />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

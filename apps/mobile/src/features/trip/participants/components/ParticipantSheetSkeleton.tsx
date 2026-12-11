import { View } from 'react-native';

import { Skeleton } from '@/shared/ui/Skeleton';

type Props = { emptyCount: number; memberCount: number; isAdmin: boolean };

// 참여 현황 시트 자리 (헤더 48, 목록 위 여백 30, 참여전 행 48 간격 12, 참여완료 행 48 간격 8)
// 하단은 ParticipantSheetActions와 같은 모양: 방장은 안내 문구와 버튼, 참여자는 안내 문구만
export function ParticipantSheetSkeleton({
  emptyCount,
  memberCount,
  isAdmin,
}: Props) {
  return (
    <View
      accessibilityLabel="참여 현황을 불러오는 중"
      accessibilityRole="progressbar"
    >
      <View className="flex-row items-start justify-between gap-10">
        <View className="ml-4 gap-2">
          <Skeleton className="rounded-6 my-[4px] h-[22px] w-[156px]" />
          <Skeleton className="rounded-6 my-[2px] h-[12px] w-[130px]" />
        </View>
        <Skeleton className="rounded-100 h-28 w-[109px]" />
      </View>
      <View className="mt-30 gap-30 pb-24">
        {emptyCount > 0 ? (
          <View className="gap-8">
            <Skeleton className="rounded-6 mx-4 my-[3px] h-[16px] w-[40px]" />
            <View className="gap-12">
              {Array.from({ length: emptyCount }, (_, key) => (
                <View
                  key={key}
                  className="border-gray-2 px-18 h-48 justify-center border-b"
                >
                  <Skeleton className="rounded-6 h-[16px] w-[60px]" />
                </View>
              ))}
            </View>
          </View>
        ) : null}
        <View className="gap-8">
          <Skeleton className="rounded-6 mx-4 my-[3px] h-[16px] w-[53px]" />
          <View style={{ height: Math.max(1, memberCount) * 56 - 8 }}>
            <Skeleton className="rounded-8 h-full w-full" />
          </View>
        </View>
      </View>
      {!isAdmin ? (
        <View className="items-center pb-20 pt-8">
          <Skeleton className="rounded-6 my-[2px] h-[12px] w-[150px]" />
        </View>
      ) : emptyCount > 0 ? (
        <View className="gap-8">
          <Skeleton className="rounded-6 my-[2px] h-[12px] w-[190px] self-center" />
          <View className="flex-row gap-12">
            <View className="flex-1">
              <Skeleton className="rounded-14 h-[56px] w-full" />
            </View>
            <View className="flex-1">
              <Skeleton className="rounded-14 h-[56px] w-full" />
            </View>
          </View>
        </View>
      ) : (
        <View className="gap-8">
          <Skeleton className="rounded-8 h-[30px] w-[260px] self-end" />
          <Skeleton className="rounded-100 h-[44px] w-[44px] self-end" />
          <Skeleton className="rounded-14 h-[56px] w-full" />
        </View>
      )}
    </View>
  );
}

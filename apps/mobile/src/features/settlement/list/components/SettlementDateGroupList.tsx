import type {
  InfiniteData,
  UseInfiniteQueryResult,
} from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';
import { View } from 'react-native';

import { SettlementDateGroupCard } from '@/features/settlement/list/components/SettlementDateGroupCard';
import {
  SettlementListSkeleton,
  SettlementRowSkeleton,
} from '@/features/settlement/list/components/SettlementListSkeleton';
import { groupSettlementsByDate } from '@/features/settlement/list/settlementList';
import type { SettlementSummary } from '@/features/settlement/settlementSchema';
import { useRefetchOnScreenFocus } from '@/shared/hooks/useRefetchOnScreenFocus';
import { useSkeletonVisible } from '@/shared/hooks/useSkeletonVisible';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

const LOAD_FAILED_MESSAGE = '정산 내역을 불러오지 못했어요.';

type SettlementDateGroupListProps<T extends SettlementSummary> = {
  query: UseInfiniteQueryResult<InfiniteData<{ data: T[] }>>;
  onPressSettlement: (settlement: T) => void;
  emptyMessage: string;
  // 바깥 ScrollView가 끝에 닿을 때마다 1씩 늘어난다.
  scrollEndCount: number;
};

// 바깥 ScrollView 안에 그려지므로 FlatList 대신 map으로 그린다(중첩 VirtualizedList 방지).
export function SettlementDateGroupList<T extends SettlementSummary>({
  query,
  onPressSettlement,
  emptyMessage,
  scrollEndCount,
}: SettlementDateGroupListProps<T>) {
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;
  const isSkeletonVisible = useSkeletonVisible(query.isPending);
  useRefetchOnScreenFocus(query.refetch);
  const groups = useMemo(
    () =>
      query.data
        ? groupSettlementsByDate(query.data.pages.flatMap((page) => page.data))
        : null,
    [query.data],
  );
  // 지출 탭에서 이미 늘어난 값으로 처음 그려질 때는 다음 페이지를 부르지 않는다.
  const handledScrollEndCountRef = useRef(scrollEndCount);

  useEffect(() => {
    if (scrollEndCount === handledScrollEndCountRef.current) return;
    handledScrollEndCountRef.current = scrollEndCount;
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [scrollEndCount, hasNextPage, isFetchingNextPage, fetchNextPage]);

  function handlePressSettlement(settlementId: string) {
    const settlement = groups
      ?.flatMap((group) => group.settlements)
      .find((item) => item.settlementId === settlementId);
    if (settlement) onPressSettlement(settlement);
  }

  function handleRetry() {
    void query.refetch();
  }

  function handleRetryNextPage() {
    void fetchNextPage();
  }

  if (query.isPending || isSkeletonVisible) {
    return isSkeletonVisible ? (
      <View className="mt-12">
        <SettlementListSkeleton />
      </View>
    ) : null;
  }
  if (!groups) {
    return (
      <View className="flex-1 items-center justify-center gap-12 py-40">
        <Text className="text-label-1 text-primary text-center font-medium">
          {LOAD_FAILED_MESSAGE}
        </Text>
        <Button
          label="다시 시도"
          variant="inline"
          onPress={handleRetry}
          className="self-center"
        />
      </View>
    );
  }
  if (groups.length === 0) {
    return (
      <View className="flex-1 items-center justify-center py-40">
        <Text className="text-label-1 text-primary text-center font-medium">
          {emptyMessage}
        </Text>
      </View>
    );
  }
  return (
    <View className="mt-12 gap-12">
      {groups.map((group) => (
        <SettlementDateGroupCard
          key={group.key}
          group={group}
          onPressSettlement={handlePressSettlement}
        />
      ))}
      {isFetchingNextPage ? <SettlementRowSkeleton /> : null}
      {query.isFetchNextPageError ? (
        <Button
          label="다시 시도"
          variant="inline"
          onPress={handleRetryNextPage}
          className="self-center"
        />
      ) : null}
    </View>
  );
}

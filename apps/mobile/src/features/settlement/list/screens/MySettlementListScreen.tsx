import { router } from 'expo-router';
import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SettlementFilterChips } from '@/features/settlement/components/SettlementFilterChips';
import { useMySettlementStatementsQuery } from '@/features/settlement/hooks/useMySettlementStatementsQuery';
import { MySettlementList } from '@/features/settlement/list/components/MySettlementList';
import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import { useTripQuery } from '@/features/trip/hooks/useTripQuery';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Text } from '@/shared/ui/Text';

const EMPTY_MESSAGE = '아직 정산 내용이 없어요.';
const SCROLL_END_THRESHOLD = 200;

type MySettlementListScreenProps = {
  tripId: string;
};

export function MySettlementListScreen({
  tripId,
}: MySettlementListScreenProps) {
  const [status, setStatus] = useState<SettlementStatus | undefined>(undefined);
  const [scrollEndCount, setScrollEndCount] = useState(0);
  const [isManualRefresh, setIsManualRefresh] = useState(false);
  const tripQuery = useTripQuery(tripId);
  const settlementsQuery = useMySettlementStatementsQuery(tripId, status);

  function handlePressBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/settlements');
  }

  function handleChangeStatus(nextStatus: SettlementStatus | undefined) {
    setStatus(nextStatus);
  }

  function handleRefresh() {
    setIsManualRefresh(true);
    void Promise.all([tripQuery.refetch(), settlementsQuery.refetch()]).finally(
      () => setIsManualRefresh(false),
    );
  }

  function handleScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const distanceFromBottom =
      contentSize.height - contentOffset.y - layoutMeasurement.height;
    if (distanceFromBottom < SCROLL_END_THRESHOLD) {
      setScrollEndCount((count) => count + 1);
    }
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader title="정산 선택" onPressBack={handlePressBack} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-24 pb-24 pt-30"
        onScroll={handleScroll}
        scrollEventThrottle={100}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefresh}
            onRefresh={handleRefresh}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {tripQuery.data ? (
          <Text
            accessibilityRole="header"
            numberOfLines={2}
            className="text-title-3 text-strong font-bold"
          >
            {tripQuery.data.name}
          </Text>
        ) : (
          <Skeleton className="rounded-6 h-[32px] w-[200px]" />
        )}
        <View className="mt-16">
          <SettlementFilterChips value={status} onChange={handleChangeStatus} />
        </View>
        <MySettlementList
          tripId={tripId}
          status={status}
          emptyMessage={EMPTY_MESSAGE}
          scrollEndCount={scrollEndCount}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

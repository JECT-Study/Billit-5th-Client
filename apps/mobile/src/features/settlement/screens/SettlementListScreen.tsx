import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { SettlementStatementRow } from '@/features/settlement/components/SettlementStatementRow';
import { useMySettlementStatementsQuery } from '@/features/settlement/hooks/useMySettlementStatementsQuery';
import {
  SETTLEMENT_STATUS_FILTER_OPTIONS,
  toSettlementStatementRow,
  type SettlementStatementRow as SettlementStatementRowData,
} from '@/features/settlement/settlementStatementRow';
import type { SettlementStatus } from '@/features/settlement/settlementStatementSchema';
import { Button } from '@/shared/ui/Button';
import { FilterChipGroup } from '@/shared/ui/FilterChipGroup';
import { ScreenHeader } from '@/shared/ui/ScreenHeader';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

function getRowKey(row: SettlementStatementRowData) {
  return row.id;
}

function renderRow({ item }: { item: SettlementStatementRowData }) {
  return <SettlementStatementRow row={item} />;
}

export function SettlementListScreen() {
  const [status, setStatus] = useState<SettlementStatus | undefined>(undefined);
  const statementsQuery = useMySettlementStatementsQuery(status);
  const rows = useMemo(
    () =>
      statementsQuery.data?.pages
        .flatMap((page) => page.data)
        .map(toSettlementStatementRow) ?? [],
    [statementsQuery.data],
  );

  function handleChangeStatus(nextStatus: SettlementStatus | undefined) {
    setStatus(nextStatus);
  }

  function handlePressRetry() {
    void statementsQuery.refetch();
  }

  function handleEndReached() {
    if (statementsQuery.hasNextPage && !statementsQuery.isFetching) {
      void statementsQuery.fetchNextPage();
    }
  }

  function renderBody() {
    if (statementsQuery.isPending) {
      return (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color={COLORS['action-primary-background']} />
        </View>
      );
    }
    if (statementsQuery.isError && rows.length === 0) {
      return (
        <View className="flex-1 items-center justify-center gap-16 px-24">
          <Text className="text-secondary text-body-2 text-center font-medium">
            정산 내역을 불러오지 못했어요.
          </Text>
          <Button
            label="다시 시도"
            variant="light"
            size="compact"
            onPress={handlePressRetry}
            className="bg-gray-1 self-center px-24"
          />
        </View>
      );
    }
    if (rows.length === 0) {
      return (
        <View className="flex-1 items-center justify-center px-24">
          <Text className="text-secondary text-body-2 text-center font-medium">
            아직 정산 내역이 없어요.
          </Text>
        </View>
      );
    }
    return (
      <FlatList
        data={rows}
        keyExtractor={getRowKey}
        renderItem={renderRow}
        onEndReached={handleEndReached}
        contentContainerClassName="gap-10 px-24 pb-40 pt-[26px]"
        ListFooterComponent={
          statementsQuery.isFetchingNextPage ? (
            <ActivityIndicator
              className="py-16"
              color={COLORS['action-primary-background']}
            />
          ) : null
        }
      />
    );
  }

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      className="bg-surface-default flex-1"
    >
      <ScreenHeader title="내 정산내역" />
      <View className="pt-30 px-24">
        <FilterChipGroup
          options={SETTLEMENT_STATUS_FILTER_OPTIONS}
          value={status}
          onChange={handleChangeStatus}
        />
      </View>
      {renderBody()}
    </SafeAreaView>
  );
}

import type { ReactElement } from 'react';
import { ActivityIndicator, FlatList } from 'react-native';

import { ExchangeRateRow } from '@/features/exchangeRate/components/ExchangeRateRow';
import {
  toggleExchangeRateSelection,
  type ExchangeRateListMode,
} from '@/features/exchangeRate/exchangeRateSelection';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import { COLORS } from '@/theme/theme.generated';

type ExchangeRateListProps = {
  mode: ExchangeRateListMode;
  records: PersonalRate[];
  selectedIds: string[];
  onChangeSelectedIds: (selectedIds: string[]) => void;
  onEndReached?: () => void;
  isFetchingNextPage?: boolean;
  header?: ReactElement;
};

function getRecordKey(record: PersonalRate) {
  return record.exchangeRateId;
}

export function ExchangeRateList({
  mode,
  records,
  selectedIds,
  onChangeSelectedIds,
  onEndReached,
  isFetchingNextPage = false,
  header,
}: ExchangeRateListProps) {
  function handlePressRow(record: PersonalRate) {
    onChangeSelectedIds(
      toggleExchangeRateSelection(mode, selectedIds, record.exchangeRateId),
    );
  }

  function handleEndReached() {
    onEndReached?.();
  }

  function renderRecord({ item }: { item: PersonalRate }) {
    return (
      <ExchangeRateRow
        record={item}
        isSelected={selectedIds.includes(item.exchangeRateId)}
        onPress={handlePressRow}
      />
    );
  }

  return (
    <FlatList
      data={records}
      keyExtractor={getRecordKey}
      renderItem={renderRecord}
      extraData={selectedIds}
      onEndReached={handleEndReached}
      ListHeaderComponent={header}
      contentContainerClassName="gap-[22px] px-20 pb-24"
      ListFooterComponent={
        isFetchingNextPage ? (
          <ActivityIndicator
            className="py-16"
            color={COLORS['action-primary-background']}
          />
        ) : null
      }
    />
  );
}

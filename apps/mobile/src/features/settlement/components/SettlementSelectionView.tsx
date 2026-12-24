import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ExpenseSummary } from '@/features/expense/expenseSchema';
import { SettlementExpenseList } from '@/features/settlement/components/SettlementExpenseList';
import { SettlementExpenseListSkeleton } from '@/features/settlement/components/SettlementExpenseListSkeleton';
import { SettlementSelectionHeader } from '@/features/settlement/components/SettlementSelectionHeader';
import { TripExpenseFilterBar } from '@/features/trip/detail/components/TripExpenseFilterBar';
import type { TripExpenseFilter } from '@/features/trip/detail/tripExpenseFilter';
import { Button } from '@/shared/ui/Button';
import { GradientText } from '@/shared/ui/GradientText';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  startDate: string;
  endDate: string;
  dates: string[];
  filter: TripExpenseFilter;
  expenses: ExpenseSummary[];
  selectedCount: number;
  selectableCount: number;
  allSelected: boolean;
  loading: boolean;
  // 금방 끝나는 로딩에서는 false로 두어 빈 자리만 보여준다.
  isSkeletonVisible: boolean;
  error: boolean;
  isSelected: (expense: ExpenseSummary) => boolean;
  onExpensePress: (expense: ExpenseSummary) => void;
  onToggleAll: () => void;
  onSelectAllDates: () => void;
  onSelectDate: (date: string) => void;
  onSelectRange: (from: string, to: string) => void;
  onClearRange: () => void;
  onRetry: () => void;
  onBack: () => void;
  onStart: () => void;
  starting: boolean;
};

export function SettlementSelectionView(props: Props) {
  return (
    <SafeAreaView
      edges={['top', 'left', 'right', 'bottom']}
      className="bg-surface-default flex-1"
    >
      <NavigationHeader
        title="정산하기"
        onPressBack={props.onBack}
        isBackDisabled={props.starting}
      />
      <View className="z-10 px-24 pt-32">
        <GradientText
          text="정산할 지출 내역을 선택해주세요"
          size="heading-1"
          family="suit-semibold"
          className="text-heading-1 font-semibold"
          startColor={COLORS['gray-8']}
          endColor={COLORS['teal-gradient-end']}
          accessibilityRole="header"
        />
        <View className="mt-24">
          <TripExpenseFilterBar
            filter={props.filter}
            startDate={props.startDate}
            endDate={props.endDate}
            expenseDates={props.dates}
            areExpenseDatesLoading={props.loading || props.error}
            onSelectAll={props.onSelectAllDates}
            onSelectDate={props.onSelectDate}
            onSelectRange={props.onSelectRange}
            onClearRange={props.onClearRange}
          />
        </View>
      </View>
      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        {props.loading ? (
          props.isSkeletonVisible ? (
            <SettlementExpenseListSkeleton />
          ) : null
        ) : props.error ? (
          <View className="items-center gap-12 py-40">
            <Text>지출 내역을 불러오지 못했어요.</Text>
            <Button
              label="다시 시도"
              variant="inline"
              onPress={props.onRetry}
            />
          </View>
        ) : (
          <>
            <SettlementSelectionHeader
              allSelected={props.allSelected}
              disabled={props.selectableCount === 0}
              onToggleAll={props.onToggleAll}
            />
            {props.expenses.length ? (
              <SettlementExpenseList
                expenses={props.expenses}
                isSelected={props.isSelected}
                onPress={props.onExpensePress}
              />
            ) : (
              <Text className="text-secondary py-40 text-center">
                지출 내역이 없어요.
              </Text>
            )}
          </>
        )}
      </ScrollView>
      <View className="px-24 pb-16 pt-12">
        <Button
          label={
            props.starting
              ? '정산 준비 중...'
              : props.selectedCount
                ? `선택한 ${props.selectedCount}건 정산하기`
                : '정산하기'
          }
          isDisabled={props.selectedCount === 0 || props.starting}
          onPress={props.onStart}
        />
      </View>
    </SafeAreaView>
  );
}

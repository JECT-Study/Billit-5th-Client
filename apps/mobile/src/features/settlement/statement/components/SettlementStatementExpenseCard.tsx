import { View } from 'react-native';

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import { formatAppliedExchangeRate } from '@/features/expense/detail/expenseDetailDisplay';
import { PAYMENT_METHOD_LABELS } from '@/features/expense/shared/paymentMethod';
import type { SettlementStatement } from '@/features/settlement/settlementSchema';
import { formatSettlementKrw } from '@/features/settlement/settlementPreviewDisplay';
import {
  formatStatementCurrencyLabel,
  formatStatementPaidDate,
} from '@/features/settlement/statement/settlementStatement';
import { Text } from '@/shared/ui/Text';

type SettlementStatementExpenseCardProps = {
  expense: SettlementStatement['expenses'][number];
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-start justify-between gap-8">
      <Text className="text-caption-1 text-placeholder font-semibold">
        {label}
      </Text>
      <Text className="text-caption-1 text-secondary shrink text-right font-semibold">
        {value}
      </Text>
    </View>
  );
}

export function SettlementStatementExpenseCard({
  expense,
}: SettlementStatementExpenseCardProps) {
  const isForeign = expense.currency !== 'KRW';

  return (
    <View className="rounded-12 gap-14 bg-white p-12">
      <View className="gap-4">
        <Text className="text-caption-1 text-strong font-medium">
          {expense.name}
        </Text>
        <View className="flex-row items-end justify-between gap-10">
          <Text className="text-heading-1 text-strong shrink font-semibold">
            {formatSettlementKrw(expense.amountKrw)}
          </Text>
          {isForeign ? (
            <Text className="text-caption-1 text-secondary font-semibold">
              {formatExpenseAmount(expense.amount, expense.currency)}
            </Text>
          ) : null}
        </View>
      </View>
      <View className="border-gray-3 gap-8 border-t pt-14">
        <InfoRow
          label="결제일"
          value={formatStatementPaidDate(expense.paidDate)}
        />
        <InfoRow
          label="결제 수단"
          value={PAYMENT_METHOD_LABELS[expense.paymentMethod]}
        />
        <InfoRow
          label="결제 통화"
          value={formatStatementCurrencyLabel(expense.currency)}
        />
        {isForeign ? (
          <InfoRow
            label="환율"
            value={formatAppliedExchangeRate(
              expense.currency,
              expense.exchangeRate,
            )}
          />
        ) : null}
      </View>
      <View className="rounded-8 bg-sky-10 gap-4 px-4 py-6">
        <Text className="text-label-1 text-strong p-4 font-semibold">
          내 부담액
        </Text>
        <View className="flex-row items-center justify-between gap-8 pl-4">
          <Text className="text-headline-1 text-strong font-semibold">
            {formatSettlementKrw(expense.shareAmountKrw)}
          </Text>
          {isForeign ? (
            <Text className="text-caption-1 text-secondary font-semibold">
              {formatExpenseAmount(expense.shareAmount, expense.currency)}
            </Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

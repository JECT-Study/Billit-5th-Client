import { View } from 'react-native';

import {
  formatAppliedExchangeRate,
  formatExchangeRateBasis,
  formatExpenseKrwAmount,
} from '@/features/expense/detail/expenseDetailDisplay';
import { PAYMENT_METHOD_LABELS } from '@/features/expense/shared/paymentMethod';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import { Text } from '@/shared/ui/Text';

type ExpenseDetailInfoCardProps = {
  expense: ExpenseDetail;
  payerName: string;
};

export function ExpenseDetailInfoCard({
  expense,
  payerName,
}: ExpenseDetailInfoCardProps) {
  const rows = [
    { label: '결제자', value: payerName },
    { label: '원화', value: formatExpenseKrwAmount(expense.amountKrw) },
    { label: '결제 수단', value: PAYMENT_METHOD_LABELS[expense.paymentMethod] },
    // 원화 지출은 환율이 항상 1이라 적용 환율을 보여주지 않는다.
    ...(expense.currency === 'KRW'
      ? []
      : [
          {
            label: '적용 환율',
            value: formatAppliedExchangeRate(
              expense.currency,
              expense.exchangeRate,
            ),
          },
        ]),
    { label: '환율 기준', value: formatExchangeRateBasis(expense) },
  ];

  return (
    <View className="bg-sky-10 rounded-8 gap-6 px-12 py-10">
      {rows.map((row) => (
        <View
          key={row.label}
          className="flex-row items-center justify-between gap-12"
        >
          <Text className="text-caption-2 text-secondary font-normal">
            {row.label}
          </Text>
          <Text
            numberOfLines={1}
            className="text-caption-2 text-strong shrink text-right font-semibold"
          >
            {row.value}
          </Text>
        </View>
      ))}
    </View>
  );
}

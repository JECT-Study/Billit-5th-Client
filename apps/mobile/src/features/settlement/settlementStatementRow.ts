import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import type {
  SettlementStatement,
  SettlementStatus,
} from '@/features/settlement/settlementStatementSchema';
import {
  formatKrw,
  formatTripDateRange,
} from '@/features/trip/list/tripListDisplay';
import type { FilterChipOption } from '@/shared/ui/FilterChipGroup';

export type SettlementStatementRow = {
  id: string;
  tripName?: string;
  period?: string;
  primaryAmount?: string;
  krwAmount?: string;
  status: SettlementStatus;
};

export const SETTLEMENT_STATUS_FILTER_OPTIONS: readonly FilterChipOption<
  SettlementStatus | undefined
>[] = [
  { label: '전체', value: undefined },
  { label: '정산중', value: 'IN_PROGRESS' },
  { label: '정산완료', value: 'COMPLETED' },
  { label: '취소됨', value: 'CANCELED' },
];

function getAmounts(
  statement: SettlementStatement,
): Pick<SettlementStatementRow, 'primaryAmount' | 'krwAmount'> {
  const krwTotal = statement.totals.find((total) => total.currency === 'KRW');
  const krwAmount = krwTotal ? formatKrw(krwTotal.amount) : undefined;

  if (statement.settlementMethod === 'KRW_UNIFIED') {
    return { primaryAmount: krwAmount };
  }

  // TODO: 외화가 여러 개일 때 표시 방식 확인 필요. 지금은 첫 외화만 보여준다.
  const foreignTotal = statement.totals.find(
    (total) => total.currency !== 'KRW',
  );
  if (!foreignTotal) return { primaryAmount: krwAmount };

  return {
    primaryAmount: formatExpenseAmount(
      foreignTotal.amount,
      foreignTotal.currency,
    ),
    krwAmount,
  };
}

export function toSettlementStatementRow(
  statement: SettlementStatement,
): SettlementStatementRow {
  return {
    id: statement.settlementId,
    tripName: statement.tripName ?? undefined,
    period:
      statement.startDate && statement.endDate
        ? formatTripDateRange(statement.startDate, statement.endDate)
        : undefined,
    ...getAmounts(statement),
    status: statement.status,
  };
}

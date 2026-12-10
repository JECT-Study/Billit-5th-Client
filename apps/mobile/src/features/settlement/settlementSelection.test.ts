import {
  filterSettlementExpenses,
  toggleSettlementExpense,
} from './settlementSelection';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';

it('필터 경계 날짜를 포함한 지출만 선택한다', () => {
  const expenses = [
    { expenseId: '1', paidDate: '2026-11-01' },
    { expenseId: '2', paidDate: '2026-11-02' },
    { expenseId: '3', paidDate: '2026-11-03' },
  ] as ExpenseSummary[];
  expect(
    filterSettlementExpenses(expenses, {
      type: 'RANGE',
      fromDate: '2026-11-02',
      toDate: '2026-11-03',
    }).map(({ expenseId }) => expenseId),
  ).toEqual(['2', '3']);
});

it('지출을 선택하고 다시 누르면 선택을 해제한다', () => {
  const selected = toggleSettlementExpense(new Set(), '1');
  expect([...selected]).toEqual(['1']);
  expect([...toggleSettlementExpense(selected, '1')]).toEqual([]);
});

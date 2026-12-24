import {
  flattenExpensePages,
  formatExpenseDateTitle,
  getNextExpensePageParam,
  groupExpensesByDate,
} from './expenseList';
import type { ExpenseSummary } from '@/features/expense/expenseSchema';

function summary(expenseId: string, paidDate: string): ExpenseSummary {
  return {
    expenseId,
    name: `지출 ${expenseId}`,
    paidDate,
    currency: 'KRW',
    amount: '1000.00',
    payerTripMemberId: '201',
    settlementId: null,
    isEditLocked: false,
  };
}

it('날짜 제목에 요일을 붙인다', () => {
  expect(formatExpenseDateTitle('2026-10-18')).toBe('2026.10.18 (일)');
  expect(formatExpenseDateTitle('2026-10-17')).toBe('2026.10.17 (토)');
  expect(formatExpenseDateTitle('2026-11-30')).toBe('2026.11.30 (월)');
});

it('서버 순서를 유지하며 결제일별로 묶는다', () => {
  const groups = groupExpensesByDate([
    summary('5', '2026-10-18'),
    summary('4', '2026-10-18'),
    summary('3', '2026-10-17'),
    summary('2', '2026-10-15'),
    summary('1', '2026-10-15'),
  ]);
  expect(groups.map((group) => group.title)).toEqual([
    '2026.10.18 (일)',
    '2026.10.17 (토)',
    '2026.10.15 (목)',
  ]);
  expect(
    groups.map((group) => group.expenses.map((item) => item.expenseId)),
  ).toEqual([['5', '4'], ['3'], ['2', '1']]);
});

it('다음 페이지에 이어지는 같은 날짜는 기존 묶음에 더한다', () => {
  const groups = groupExpensesByDate([
    summary('3', '2026-10-18'),
    summary('2', '2026-10-18'),
    summary('1', '2026-10-18'),
  ]);
  expect(groups).toHaveLength(1);
  expect(groups[0]?.expenses).toHaveLength(3);
});

it('빈 목록은 빈 묶음이다', () => {
  expect(groupExpensesByDate([])).toEqual([]);
});

function page(expenseIds: string[], pageNumber: number, hasNext: boolean) {
  return {
    data: expenseIds.map((id) => summary(id, '2026-10-18')),
    page: { page: pageNumber, size: 20, totalElements: 40, hasNext },
  };
}

it('다음 페이지가 있을 때만 다음 페이지 번호를 돌려준다', () => {
  expect(getNextExpensePageParam(page(['2'], 0, true))).toBe(1);
  expect(getNextExpensePageParam(page(['1'], 1, false))).toBeUndefined();
});

it('페이지를 이어 붙이며 중복된 지출은 한 번만 남긴다', () => {
  expect(
    flattenExpensePages([
      page(['4', '3'], 0, true),
      page(['3', '2', '1'], 1, false),
    ]).map((expense) => expense.expenseId),
  ).toEqual(['4', '3', '2', '1']);
});

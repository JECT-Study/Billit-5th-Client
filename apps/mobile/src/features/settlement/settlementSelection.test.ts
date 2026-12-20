import {
  checkSettlementExpense,
  filterSettlementExpenses,
  findUnavailableExpenses,
  getSelectableSettlementExpenses,
  isSettlementExpenseSelectable,
  isSettlementExpenseVisible,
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

it('진행 중인 내 정산의 지출만 미정산 지출과 함께 유지한다', () => {
  const unsettled = { expenseId: '1', settlementId: null } as ExpenseSummary;
  const ownDraft = {
    expenseId: '2',
    settlementId: 'draft-1',
  } as ExpenseSummary;
  const otherSettlement = {
    expenseId: '3',
    settlementId: 'other-1',
  } as ExpenseSummary;

  expect(
    [unsettled, ownDraft, otherSettlement]
      .filter((expense) => isSettlementExpenseVisible(expense, 'draft-1'))
      .map((expense) => expense.expenseId),
  ).toEqual(['1', '2']);
  expect(isSettlementExpenseVisible(ownDraft, null)).toBe(false);
  expect(
    isSettlementExpenseSelectable(
      { ...ownDraft, isEditLocked: true },
      'draft-1',
    ),
  ).toBe(false);
});

it('필터 안에서 수정 중이거나 다른 정산에 묶인 지출을 빼고 선택 가능한 지출만 고른다', () => {
  const expenses = [
    { expenseId: '1', paidDate: '2026-11-01', isEditLocked: false },
    { expenseId: '2', paidDate: '2026-11-02', isEditLocked: true },
    { expenseId: '3', paidDate: '2026-11-02', isEditLocked: false },
    {
      expenseId: '4',
      paidDate: '2026-11-02',
      isEditLocked: false,
      settlementId: 'other',
    },
    {
      expenseId: '5',
      paidDate: '2026-11-02',
      isEditLocked: false,
      settlementId: 'mine',
    },
  ] as ExpenseSummary[];
  expect(
    getSelectableSettlementExpenses(
      expenses,
      { type: 'DATE', date: '2026-11-02' },
      'mine',
    ).map(({ expenseId }) => expenseId),
  ).toEqual(['3', '5']);
});

it('다시 받은 목록으로 지출이 사라졌는지, 잠겼는지, 선택할 수 있는지 구분한다', () => {
  const expenses = [
    { expenseId: '1', settlementId: null, isEditLocked: false },
    { expenseId: '2', settlementId: null, isEditLocked: true },
    { expenseId: '3', settlementId: 'other', isEditLocked: false },
    { expenseId: '4', settlementId: 'mine', isEditLocked: false },
  ] as ExpenseSummary[];
  const check = (expenseId: string) =>
    checkSettlementExpense(expenses, expenseId, 'mine');

  expect(check('1')).toBe('selectable');
  expect(check('2')).toBe('locked');
  expect(check('3')).toBe('missing');
  expect(check('4')).toBe('selectable');
  expect(check('5')).toBe('missing');
});

it('정산할 수 없게 된 지출만 고르고 수정 중인 지출이 있는지 알려준다', () => {
  const expenses = [
    { expenseId: '1', settlementId: null, isEditLocked: false },
    { expenseId: '2', settlementId: null, isEditLocked: true },
    { expenseId: '3', settlementId: 'other', isEditLocked: false },
  ] as ExpenseSummary[];

  expect(findUnavailableExpenses(expenses, ['1', '2', '3'], null)).toEqual({
    expenseIds: ['2', '3'],
    hasLocked: true,
  });
  expect(findUnavailableExpenses(expenses, ['1', '3', '4'], null)).toEqual({
    expenseIds: ['3', '4'],
    hasLocked: false,
  });
  expect(findUnavailableExpenses(expenses, ['1'], null)).toEqual({
    expenseIds: [],
    hasLocked: false,
  });
});

import { useInfiniteQuery } from '@tanstack/react-query';

import {
  EXPENSE_LIST_PAGE_SIZE,
  useExpensesQuery,
} from '@/features/expense/list/hooks/useExpensesQuery';
import { expenseKeys } from '@/features/expense/expenseKeys';
import { getExpenses } from '@/features/expense/services/expenseApi';

jest.mock('@tanstack/react-query', () => ({
  useInfiniteQuery: jest.fn(),
  infiniteQueryOptions: (options: unknown) => options,
}));

jest.mock('@/features/expense/services/expenseApi', () => ({
  getExpenses: jest.fn(),
}));

function getQueryOptions() {
  const options = jest.mocked(useInfiniteQuery).mock.calls[0]?.[0];
  if (!options) throw new Error('useInfiniteQuery options are missing');
  return options;
}

beforeEach(() => jest.resetAllMocks());

it('날짜 조건별 키로 첫 페이지부터 20개씩 조회한다', async () => {
  const dateQuery = { fromDate: '2026-10-18', toDate: '2026-10-18' };
  useExpensesQuery('1', dateQuery);

  const options = getQueryOptions();
  const queryFn = options.queryFn as (context: {
    pageParam: number;
  }) => Promise<unknown>;
  await queryFn({ pageParam: 2 });

  expect(options.queryKey).toEqual(expenseKeys.list('1', dateQuery));
  expect(options.initialPageParam).toBe(0);
  expect(EXPENSE_LIST_PAGE_SIZE).toBe(20);
  expect(getExpenses).toHaveBeenCalledWith('1', {
    fromDate: '2026-10-18',
    toDate: '2026-10-18',
    page: 2,
    size: 20,
  });
});

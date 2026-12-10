import { getAllExpenses } from './useExpenseDatesQuery';
import { getExpenses } from '@/features/expense/services/expenseApi';

jest.mock('@/features/expense/services/expenseApi', () => ({
  getExpenses: jest.fn(),
}));

it('모든 페이지에서 지출을 수집한다', async () => {
  jest
    .mocked(getExpenses)
    .mockResolvedValueOnce({
      data: [
        { expenseId: '1', paidDate: '2026-11-12' },
        { expenseId: '2', paidDate: '2026-11-12' },
      ],
      page: { page: 0, size: 100, totalElements: 3, hasNext: true },
    } as Awaited<ReturnType<typeof getExpenses>>)
    .mockResolvedValueOnce({
      data: [{ expenseId: '3', paidDate: '2026-11-10' }],
      page: { page: 1, size: 100, totalElements: 3, hasNext: false },
    } as Awaited<ReturnType<typeof getExpenses>>);

  await expect(getAllExpenses('123')).resolves.toHaveLength(3);
  expect(getExpenses).toHaveBeenNthCalledWith(2, '123', { page: 1, size: 100 });
});

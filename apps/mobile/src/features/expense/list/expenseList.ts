import type {
  ExpenseListResponse,
  ExpenseSummary,
} from '@/features/expense/expenseSchema';

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

/** 2026-10-18 → 2026.10.18 (토) */
export function formatExpenseDateTitle(isoDate: string) {
  const weekday = new Date(`${isoDate}T00:00:00Z`).getUTCDay();
  return `${isoDate.replaceAll('-', '.')} (${WEEKDAY_LABELS[weekday] ?? ''})`;
}

export type ExpenseDateGroup = {
  date: string;
  title: string;
  expenses: ExpenseSummary[];
};

export function groupExpensesByDate(
  expenses: ExpenseSummary[],
): ExpenseDateGroup[] {
  const groups: ExpenseDateGroup[] = [];
  const groupByDate = new Map<string, ExpenseDateGroup>();
  for (const expense of expenses) {
    const existing = groupByDate.get(expense.paidDate);
    if (existing) {
      existing.expenses.push(expense);
      continue;
    }
    const group = {
      date: expense.paidDate,
      title: formatExpenseDateTitle(expense.paidDate),
      expenses: [expense],
    };
    groupByDate.set(expense.paidDate, group);
    groups.push(group);
  }
  return groups;
}

export function getNextExpensePageParam(lastPage: ExpenseListResponse) {
  return lastPage.page.hasNext ? lastPage.page.page + 1 : undefined;
}

// 페이지를 불러오는 사이 지출이 추가되면 같은 지출이 다음 페이지에 다시 올 수 있다.
export function flattenExpensePages(pages: ExpenseListResponse[]) {
  const seenIds = new Set<string>();
  return pages
    .flatMap((page) => page.data)
    .filter((expense) => {
      if (seenIds.has(expense.expenseId)) return false;
      seenIds.add(expense.expenseId);
      return true;
    });
}

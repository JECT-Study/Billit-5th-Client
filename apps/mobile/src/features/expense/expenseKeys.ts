import { tripKeys } from '@/features/trip/tripKeys';

type ExpenseDateQuery = { fromDate?: string; toDate?: string };

// 여행 키 아래에 두어, tripKeys.all을 무효화하는 기존 흐름(지출 등록 등)이 지출 목록도 새로 받게 한다.
export const expenseKeys = {
  all: [...tripKeys.all, 'expenses'] as const,
  trip: (tripId: string) => [...expenseKeys.all, tripId] as const,
  lists: (tripId: string) => [...expenseKeys.trip(tripId), 'list'] as const,
  dates: (tripId: string) => [...expenseKeys.trip(tripId), 'dates'] as const,
  list: (tripId: string, dateQuery: ExpenseDateQuery) =>
    [
      ...expenseKeys.lists(tripId),
      dateQuery.fromDate ?? null,
      dateQuery.toDate ?? null,
    ] as const,
  detail: (tripId: string, expenseId: string) =>
    [...expenseKeys.trip(tripId), 'detail', expenseId] as const,
};

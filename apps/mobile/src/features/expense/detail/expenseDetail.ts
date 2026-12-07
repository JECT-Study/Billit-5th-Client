import { getTripDetailLoadErrorNotice } from '@/features/trip/detail/tripDetail';
import {
  NO_ACCESS_MESSAGE,
  type TripSettingsNotice,
} from '@/features/trip/settings/tripSettings';
import { parseApiError } from '@/lib/apiError';

export type ExpenseDetailNotice = TripSettingsNotice;

export const DELETED_EXPENSE_NOTICE: ExpenseDetailNotice = {
  message: '삭제된 지출이에요.',
  exitTo: 'back',
};

const EXPENSE_LOAD_FAILED_MESSAGE =
  '지출 내역을 불러오지 못했어요. 다시 시도해주세요.';

// 403은 여행방에 접근할 수 없다는 뜻이라 여행 상세처럼 여행 목록으로 보낸다.
export function getExpenseLoadErrorNotice(error: unknown): ExpenseDetailNotice {
  const apiError = parseApiError(error);

  if (apiError?.status === 404) return DELETED_EXPENSE_NOTICE;
  if (apiError?.status === 403) {
    return { message: NO_ACCESS_MESSAGE, exitTo: 'trips' };
  }
  return {
    message: apiError?.message ?? EXPENSE_LOAD_FAILED_MESSAGE,
    exitTo: 'back',
  };
}

type ExpenseDetailQueryState = {
  tripId: string | undefined;
  expenseId: string | undefined;
  expenseError: unknown;
  tripError: unknown;
};

export function getExpenseDetailNotice({
  tripId,
  expenseId,
  expenseError,
  tripError,
}: ExpenseDetailQueryState): ExpenseDetailNotice | null {
  if (!tripId || !expenseId) return DELETED_EXPENSE_NOTICE;
  if (expenseError) return getExpenseLoadErrorNotice(expenseError);
  if (tripError) return getTripDetailLoadErrorNotice(tripError);
  return null;
}

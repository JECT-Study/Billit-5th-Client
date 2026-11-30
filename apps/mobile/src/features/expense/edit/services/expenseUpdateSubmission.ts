import {
  EDIT_LOCK_EXPIRED_MESSAGE,
  getEditLockErrorMessage,
} from '@/features/expense/edit/editLock';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import {
  getExpense,
  updateExpense,
  type ExpenseRequest,
} from '@/features/expense/services/expenseApi';
import { parseApiError } from '@/lib/apiError';

function hasSameIds(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const ids = new Set(a);
  return b.every((id) => ids.has(id));
}

/** 다시 조회한 지출에 보낸 수정 내용이 모두 반영돼 있는지 */
export function isExpenseUpdateApplied(
  expense: ExpenseDetail,
  request: ExpenseRequest,
) {
  return (
    expense.splitType === request.splitType &&
    expense.name === request.name &&
    expense.currency === request.currency &&
    expense.paidDate === request.paidDate &&
    expense.paymentMethod === request.paymentMethod &&
    expense.payerTripMemberId === request.payerTripMemberId &&
    expense.originalAmount === request.originalAmount &&
    expense.discountAmount === request.discountAmount &&
    expense.exchangeRate === request.exchangeRate &&
    expense.exchangeRateSource === request.exchangeRateSource &&
    expense.exchangeRateProvider === (request.exchangeRateProvider ?? null) &&
    expense.exchangeRateBaseDate === (request.exchangeRateBaseDate ?? null) &&
    hasSameIds(
      expense.shares.map((share) => share.tripMemberId),
      request.tripMemberIds,
    )
  );
}

export type ExpenseUpdateResult =
  | { status: 'saved'; isConfirmedByRefetch: boolean }
  | { status: 'rejected'; message: string }
  | { status: 'uncertain' };

type SubmitExpenseUpdateOptions = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  request: ExpenseRequest;
  isLockValid: () => boolean;
};

/**
 * 지출 수정(EXP-07). Idempotency-Key가 없어 응답을 받지 못하면 상세(EXP-02)를 다시 조회해 반영됐는지 확인한다.
 * 반영되지 않았고 잠금이 아직 유효하면 같은 토큰으로 다시 시도할 수 있다.
 */
export async function submitExpenseUpdate({
  tripId,
  expenseId,
  lockToken,
  request,
  isLockValid,
}: SubmitExpenseUpdateOptions): Promise<ExpenseUpdateResult> {
  try {
    await updateExpense(tripId, expenseId, request, lockToken);
    return { status: 'saved', isConfirmedByRefetch: false };
  } catch (cause) {
    const status = parseApiError(cause)?.status;
    if (status && status >= 400 && status < 500) {
      return { status: 'rejected', message: getEditLockErrorMessage(cause) };
    }
  }
  try {
    const latest = await getExpense(tripId, expenseId);
    if (isExpenseUpdateApplied(latest, request)) {
      return { status: 'saved', isConfirmedByRefetch: true };
    }
  } catch {
    // 다시 조회도 실패하면 반영 여부를 모르는 상태로 둔다.
  }
  if (!isLockValid()) {
    return { status: 'rejected', message: EDIT_LOCK_EXPIRED_MESSAGE };
  }
  return { status: 'uncertain' };
}

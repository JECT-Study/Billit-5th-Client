import {
  EDIT_LOCK_EXPIRED_MESSAGE,
  getEditLockErrorMessage,
} from '@/features/expense/edit/editLock';
import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import {
  getExpense,
  updateExpense,
  type ExpenseItemRequest,
  type ExpenseRequest,
} from '@/features/expense/services/expenseApi';
import { parseApiError } from '@/lib/apiError';
import { reportError } from '@/lib/sentry';

function hasSameIds(a: string[], b: string[]) {
  if (a.length !== b.length) return false;
  const ids = new Set(a);
  return b.every((id) => ids.has(id));
}

// 서버는 요청한 순서대로 sortOrder를 매기므로 같은 위치끼리 비교한다.
function hasSameItems(
  items: ExpenseDetail['items'],
  requestItems: ExpenseItemRequest[],
) {
  return (
    items.length === requestItems.length &&
    items.every((item, index) => {
      const requestItem = requestItems[index];
      return (
        item.name === requestItem.name &&
        item.amount === requestItem.amount &&
        item.discountAmount === requestItem.discountAmount &&
        hasSameIds(item.tripMemberIds, requestItem.tripMemberIds)
      );
    })
  );
}

function hasSameSplit(expense: ExpenseDetail, request: ExpenseRequest) {
  if (request.splitType === 'BY_ITEM')
    return hasSameItems(expense.items, request.items);
  return hasSameIds(
    expense.shares.map((share) => share.tripMemberId),
    request.tripMemberIds,
  );
}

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
    expense.amount === request.amount &&
    expense.discountAmount === request.discountAmount &&
    expense.exchangeRate === request.exchangeRate &&
    expense.exchangeRateSource === request.exchangeRateSource &&
    expense.exchangeRateProvider === (request.exchangeRateProvider ?? null) &&
    expense.exchangeRateBaseDate === (request.exchangeRateBaseDate ?? null) &&
    hasSameSplit(expense, request)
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
    reportError(cause);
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
  } catch (cause) {
    reportError(cause);
  }
  if (!isLockValid()) {
    return { status: 'rejected', message: EDIT_LOCK_EXPIRED_MESSAGE };
  }
  return { status: 'uncertain' };
}

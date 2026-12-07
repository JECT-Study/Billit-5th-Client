import { parseDecimal } from '@/features/expense/shared/expenseCalculation';
import type { Currency } from '@/shared/currency';
import type { Participant } from '@/features/trip/tripDetailSchema';

type RequiredExpenseFields = {
  name: string;
  amount: string;
  currency: string | undefined;
  exchangeRate: string;
  payerId: string | null;
  participantIds: string[];
};

export function hasMissingExpenseFields(
  fields: RequiredExpenseFields,
): boolean {
  return (
    !fields.name.trim() ||
    !fields.amount.trim() ||
    !fields.currency ||
    !fields.exchangeRate.trim() ||
    !fields.payerId ||
    fields.participantIds.length === 0
  );
}
export const EXPENSE_NAME_MAX_LENGTH = 20;
export const ORIGINAL_AMOUNT_LIMIT = 1000000000000n;

type ExpenseValidationInput = {
  tripId: string | undefined;
  tripStatus: string | undefined;
  currency: Currency | undefined;
  name: string;
  amount: string;
  discount: string;
  exchangeRate: string;
  participants: Participant[];
  participantIds: string[];
  payerId: string | null;
  // 수정 전 결제자는 나갔거나 탈퇴했어도 서버가 다시 받아준다(EXP-07).
  originalPayerId?: string;
  isRateFetching: boolean;
};

export function validateExpense(input: ExpenseValidationInput) {
  const decimals = input.currency === 'KRW' || input.currency === 'JPY' ? 0 : 2;
  const paidAmount = parseDecimal(input.amount, decimals);
  const discountAmount = parseDecimal(input.discount || '0', decimals);
  const rate = parseDecimal(input.exchangeRate);
  const isOriginalAmountExceeded =
    paidAmount !== null &&
    discountAmount !== null &&
    paidAmount + discountAmount >= ORIGINAL_AMOUNT_LIMIT;
  const isKrwAmountExceeded =
    paidAmount !== null &&
    rate !== null &&
    rate > 0n &&
    (paidAmount * rate + 5000n) / 10000n >= 10000000000n;
  const payer = input.participants.find(
    (p) => p.tripMemberId === input.payerId,
  );
  const isValid = Boolean(
    input.tripId &&
    input.tripStatus === 'CONFIRMED' &&
    input.currency &&
    input.name.trim() &&
    input.name.length <= EXPENSE_NAME_MAX_LENGTH &&
    paidAmount !== null &&
    discountAmount !== null &&
    !isOriginalAmountExceeded &&
    rate !== null &&
    rate > 0n &&
    !isKrwAmountExceeded &&
    input.participantIds.length > 0 &&
    input.participantIds.every((id) =>
      input.participants.some((p) => p.tripMemberId === id),
    ) &&
    (payer?.participantStatus === 'MEMBER' ||
      (input.payerId !== null && input.payerId === input.originalPayerId)) &&
    !input.isRateFetching,
  );
  return {
    paidAmount,
    discountAmount,
    rate,
    isValid,
    isOriginalAmountExceeded,
    isKrwAmountExceeded,
  };
}

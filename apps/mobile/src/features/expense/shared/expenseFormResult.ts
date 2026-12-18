import type { Participant } from '@/features/trip/tripDetailSchema';
import { getExpenseFormErrors } from '@/features/expense/shared/expenseFormErrors';
import {
  hasMissingExpenseItemFields,
  validateExpenseItems,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import {
  hasMissingExpenseFields,
  validateExpense,
} from '@/features/expense/shared/expenseValidation';
import type { Currency } from '@/shared/currency';

type ExpenseFormResultInput = {
  tripId: string | undefined;
  tripStatus: string | undefined;
  splitType: 'EQUAL' | 'BY_ITEM';
  currency: Currency | undefined;
  name: string;
  amount: string;
  discount: string;
  exchangeRate: string;
  isRateFetching: boolean;
  participants: Participant[];
  selectedParticipants: string[];
  items: ExpenseItemInput[];
  itemParticipants: string[];
  payerId: string | null;
  // 수정 전 결제자는 나갔거나 탈퇴했어도 서버가 다시 받아준다(EXP-07).
  originalPayerId?: string;
};

/** 지출 등록과 수정 폼의 검증 결과와 에러 문구를 한 번에 구한다. */
export function getExpenseFormResult(input: ExpenseFormResultInput) {
  const isByItem = input.splitType === 'BY_ITEM';
  const participantIds = isByItem
    ? input.itemParticipants
    : input.selectedParticipants;
  // 1/N 지출에는 할인을 넣을 수 없다.
  const discount = isByItem ? input.discount : '';
  const validation = validateExpense({
    tripId: input.tripId,
    tripStatus: input.tripStatus,
    currency: input.currency,
    name: input.name,
    amount: input.amount,
    discount,
    exchangeRate: input.exchangeRate,
    participants: input.participants,
    participantIds,
    payerId: input.payerId,
    originalPayerId: input.originalPayerId,
    isRateFetching: input.isRateFetching,
  });
  const { paidAmount, discountAmount } = validation;
  const itemResult =
    isByItem && input.currency && paidAmount !== null && discountAmount !== null
      ? validateExpenseItems(
          input.items,
          input.currency,
          paidAmount,
          discountAmount,
        )
      : null;
  const isValid =
    validation.isValid && (!isByItem || Boolean(itemResult?.valid));
  const errors = getExpenseFormErrors({
    currency: input.currency,
    amount: input.amount,
    discount,
    exchangeRate: input.exchangeRate,
    validation,
    splitType: input.splitType,
    items: input.items,
    itemResult,
  });
  const hasMissingFields =
    hasMissingExpenseFields({
      name: input.name,
      amount: input.amount,
      currency: input.currency,
      exchangeRate: input.exchangeRate,
      payerId: input.payerId,
      participantIds,
    }) ||
    (isByItem && hasMissingExpenseItemFields(input.items));
  return {
    validation,
    itemResult,
    isValid,
    errors,
    participantIds,
    hasMissingFields,
  };
}

export type ExpenseFormResult = ReturnType<typeof getExpenseFormResult>;

const MISSING_FIELDS_MESSAGE = '필수 입력란을 채워주세요!';
const ITEM_INVALID_MESSAGE = '품목 정보와 금액을 확인해주세요.';

/** 다음 단계로 넘어가지 못할 때 띄울 토스트 문구. 보여줄 문구가 없으면 null. */
export function getExpenseFormInvalidMessage(result: ExpenseFormResult) {
  if (result.isValid) return null;
  if (result.hasMissingFields) return MISSING_FIELDS_MESSAGE;
  if (result.itemResult && !result.itemResult.valid)
    return ITEM_INVALID_MESSAGE;
  return null;
}

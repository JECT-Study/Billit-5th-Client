import type { ExpenseFormResult } from '@/features/expense/shared/expenseFormResult';
import {
  validateExpenseItem,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import { EXPENSE_NAME_MAX_LENGTH } from '@/features/expense/shared/expenseValidation';
import type { Currency } from '@/shared/currency';

export type ExpenseFormField =
  'name' | 'amount' | 'discount' | 'participants' | 'payer' | 'rate';

export type ExpenseFormErrorField =
  { kind: 'field'; field: ExpenseFormField } | { kind: 'item'; key: string };

type ExpenseFormErrorFieldInput = {
  splitType: 'EQUAL' | 'BY_ITEM';
  name: string;
  currency: Currency | undefined;
  items: ExpenseItemInput[];
  selectedParticipants: string[];
  hasPayer: boolean;
  isRateFetching: boolean;
  result: Pick<ExpenseFormResult, 'validation' | 'errors'>;
};

function getFirstItemErrorKey(
  items: ExpenseItemInput[],
  currency: Currency,
): string | null {
  for (const item of items) {
    const result = validateExpenseItem(item, currency);
    if (!result.isNameValid) return `${item.id}:name`;
    if (result.amount === null) return `${item.id}:amount`;
    if (!item.participantIds.length) return `${item.id}:participants`;
    if (!result.isDiscountValid) return `${item.id}:discount`;
  }
  return null;
}

/** 다음 단계로 넘어가지 못할 때 화면 위에서부터 처음 만나는 잘못된 입력란을 찾는다. */
export function getFirstExpenseErrorField({
  splitType,
  name,
  currency,
  items,
  selectedParticipants,
  hasPayer,
  isRateFetching,
  result,
}: ExpenseFormErrorFieldInput): ExpenseFormErrorField | null {
  const { paidAmount, rate } = result.validation;
  const { discountError, amountMismatchError, rateError } = result.errors;
  if (!name.trim() || name.length > EXPENSE_NAME_MAX_LENGTH)
    return { kind: 'field', field: 'name' };
  if (!currency || paidAmount === null)
    return { kind: 'field', field: 'amount' };
  if (splitType === 'BY_ITEM') {
    const itemKey = getFirstItemErrorKey(items, currency);
    if (itemKey) return { kind: 'item', key: itemKey };
    if (discountError) return { kind: 'field', field: 'discount' };
    if (amountMismatchError) return { kind: 'field', field: 'amount' };
  }
  if (splitType === 'EQUAL' && !selectedParticipants.length)
    return { kind: 'field', field: 'participants' };
  if (!hasPayer) return { kind: 'field', field: 'payer' };
  if (!isRateFetching && (rate === null || rate <= 0n || rateError))
    return { kind: 'field', field: 'rate' };
  return null;
}

/** 정산 대상자(1/N) 또는 품목별 참여자가 비어 있는 오류인지 확인한다. */
export function isParticipantErrorField(errorField: ExpenseFormErrorField) {
  return errorField.kind === 'item'
    ? errorField.key.endsWith(':participants')
    : errorField.field === 'participants';
}

/** 품목 참여자를 고를 때 어떤 품목인지 알 수 있게 품목명 칸부터 보이도록 스크롤한다. */
export function getItemScrollKey(key: string) {
  return key.endsWith(':participants')
    ? `${key.slice(0, -':participants'.length)}:name`
    : key;
}

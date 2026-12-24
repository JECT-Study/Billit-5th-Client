import { ORIGINAL_AMOUNT_LIMIT } from './expenseValidation';
import { parseDecimal } from '@/features/expense/shared/expenseCalculation';
import type { Currency } from '@/shared/currency';

export type ExpenseItemInput = {
  id: string;
  name: string;
  amount: string;
  discount: string;
  participantIds: string[];
  isRemainderItem?: boolean;
};

export const EXPENSE_ITEM_NAME_MAX_LENGTH = 50;

export function getMissingExpenseItemFields(item: ExpenseItemInput) {
  return {
    name: !item.name.trim(),
    amount: !item.amount.trim(),
    participants: item.participantIds.length === 0,
  };
}

export function hasMissingExpenseItemFields(items: ExpenseItemInput[]) {
  return (
    items.length === 0 ||
    items.some((item) => {
      const missing = getMissingExpenseItemFields(item);
      return missing.name || missing.amount || missing.participants;
    })
  );
}

export function validateExpenseItem(
  item: ExpenseItemInput,
  currency: Currency | undefined,
) {
  const decimals = currency === 'KRW' || currency === 'JPY' ? 0 : 2;
  const amount = parseDecimal(item.amount, decimals);
  const discount = parseDecimal(item.discount || '0', decimals);
  const isNameValid =
    item.name.trim().length >= 1 &&
    item.name.length <= EXPENSE_ITEM_NAME_MAX_LENGTH;
  const isDiscountValid =
    discount !== null && amount !== null && discount <= amount;
  return {
    amount,
    discount,
    isNameValid,
    isDiscountValid,
    isValid:
      isNameValid &&
      amount !== null &&
      isDiscountValid &&
      item.participantIds.length > 0 &&
      new Set(item.participantIds).size === item.participantIds.length,
  };
}

export function getItemParticipantIds(items: ExpenseItemInput[]) {
  return [...new Set(items.flatMap((item) => item.participantIds))];
}

export function validateExpenseItems(
  items: ExpenseItemInput[],
  currency: Currency,
  paid: bigint,
  discount: bigint,
) {
  const parsedItems = items.map((item) => ({
    item,
    ...validateExpenseItem(item, currency),
  }));
  const ids = getItemParticipantIds(items);
  const hasRemainderItem = items.some((item) => item.isRemainderItem);
  let valueSum = 0n;
  let itemDiscount = 0n;
  for (const { amount, discount: lineDiscount } of parsedItems) {
    if (amount === null || lineDiscount === null || lineDiscount > amount) {
      return {
        valid: false,
        amountStatus: null,
        remainder: null,
        displayRemainder: null,
        amountRemainder: null,
        overallDiscount: discount,
        isOriginalAmountExceeded: false,
        ids,
        parsedItems,
      } as const;
    }
    valueSum += amount;
    itemDiscount += lineDiscount;
  }
  const isOriginalAmountExceeded =
    paid + discount + itemDiscount >= ORIGINAL_AMOUNT_LIMIT;
  // 화면 차액에는 전체 할인을 넣지 않는다. 서버의 할인 전 품목 합계는
  // 실제 결제액 + 품목 할인 + 전체 할인과 같아야 하므로 요청 차액은 다르다.
  const displayRemainder = paid + itemDiscount - valueSum;
  const remainder = displayRemainder + discount;
  // 화면에서 만든 '기타' 품목 하나에 전체 할인을 더해 서버로 보낸다.
  // 그 품목이 있으면 화면 차액이 0일 때 서버 합계도 맞는다.
  const amountRemainder = hasRemainderItem ? displayRemainder : remainder;
  const amountStatus = isOriginalAmountExceeded
    ? null
    : amountRemainder < 0n
      ? 'excess'
      : amountRemainder === 0n
        ? 'matched'
        : displayRemainder > 0n
          ? 'distributable'
          : 'inconsistent';
  return {
    valid:
      parsedItems.every((item) => item.isValid) &&
      items.length > 0 &&
      !isOriginalAmountExceeded &&
      amountStatus === 'matched',
    isOriginalAmountExceeded,
    amountStatus,
    remainder,
    displayRemainder,
    amountRemainder,
    overallDiscount: discount,
    ids,
    parsedItems,
  } as const;
}

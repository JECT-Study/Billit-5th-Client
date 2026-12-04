import { ORIGINAL_AMOUNT_LIMIT } from './expenseValidation';
import { parseDecimal } from '@/features/expense/shared/expenseCalculation';
import type { Currency } from '@/shared/currency';

export type ExpenseItemInput = {
  id: string;
  name: string;
  amount: string;
  discount: string;
  participantIds: string[];
};

export function validateExpenseItem(
  item: ExpenseItemInput,
  currency: Currency | undefined,
) {
  const decimals = currency === 'KRW' || currency === 'JPY' ? 0 : 2;
  const amount = parseDecimal(item.amount, decimals);
  const discount = parseDecimal(item.discount || '0', decimals);
  const isNameValid =
    /^[가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 ]{1,12}$/.test(item.name) &&
    item.name.trim().length >= 1;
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
  isDistributeRemainder: boolean,
) {
  const parsedItems = items.map((item) => ({
    item,
    ...validateExpenseItem(item, currency),
  }));
  const ids = getItemParticipantIds(items);
  let valueSum = 0n;
  let itemDiscount = 0n;
  for (const { amount, discount: lineDiscount } of parsedItems) {
    if (amount === null || lineDiscount === null || lineDiscount > amount) {
      return {
        valid: false,
        amountStatus: null,
        remainder: null,
        displayRemainder: null,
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
  // 서버 기준 초과/일치, 화면에서 분배할 차액, 화면에 차액이 없는 불일치.
  const amountStatus = isOriginalAmountExceeded
    ? null
    : remainder < 0n
      ? 'excess'
      : remainder === 0n
        ? 'matched'
        : displayRemainder > 0n
          ? 'distributable'
          : 'inconsistent';
  return {
    valid:
      parsedItems.every((item) => item.isValid) &&
      items.length > 0 &&
      !isOriginalAmountExceeded &&
      (amountStatus === 'matched' ||
        (amountStatus === 'distributable' &&
          isDistributeRemainder &&
          ids.length > 0)),
    isOriginalAmountExceeded,
    amountStatus,
    remainder,
    displayRemainder,
    ids,
    parsedItems,
  } as const;
}

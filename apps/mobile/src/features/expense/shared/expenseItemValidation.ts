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


import { decimalString } from '@/features/expense/shared/expenseCalculation';
import type { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import type { ExpenseItemRequest } from '@/features/expense/services/expenseApi';

export function makeExpenseItemRequests(
  validation: ReturnType<typeof validateExpenseItems>,
): ExpenseItemRequest[] {
  if (!validation.valid)
    throw new Error('유효하지 않은 품목은 요청할 수 없습니다.');
  const discountItemId = validation.parsedItems.find(
    ({ item }) => item.isRemainderItem,
  )?.item.id;
  const items = validation.parsedItems.map(({ item, amount, discount }) => {
    if (amount === null || discount === null)
      throw new Error('품목 금액을 확인해주세요.');
    return {
      name: item.name.trim(),
      amount: decimalString(
        amount + (item.id === discountItemId ? validation.overallDiscount : 0n),
      ),
      discountAmount: decimalString(discount),
      tripMemberIds: item.participantIds,
    };
  });
  return items;
}

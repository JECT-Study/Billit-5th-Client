import { decimalString } from '@/features/expense/shared/expenseCalculation';
import type { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import type { ExpenseItemRequest } from '@/features/expense/services/expenseApi';

export function makeExpenseItemRequests(
  validation: ReturnType<typeof validateExpenseItems>,
): ExpenseItemRequest[] {
  if (!validation.valid)
    throw new Error('유효하지 않은 품목은 요청할 수 없습니다.');
  const items = validation.parsedItems.map(({ item, amount, discount }) => {
    if (amount === null || discount === null)
      throw new Error('품목 금액을 확인해주세요.');
    return {
      name: item.name.trim(),
      amount: decimalString(amount),
      discountAmount: decimalString(discount),
      tripMemberIds: item.participantIds,
    };
  });
  // 분배를 선택한 경우 전체 할인 전 차액과 기존 품목의 정산 대상자 합집합을 보낸다
  if (validation.amountStatus === 'distributable')
    items.push({
      name: '남은 금액',
      amount: decimalString(validation.remainder),
      discountAmount: '0.00',
      tripMemberIds: validation.ids,
    });
  return items;
}

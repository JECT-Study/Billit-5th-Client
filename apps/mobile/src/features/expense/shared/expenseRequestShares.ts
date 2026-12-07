import {
  calculateEqualShares,
  calculateItemShares,
  parseDecimal,
} from '@/features/expense/shared/expenseCalculation';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';

export function calculateRequestShares(request: ExpenseRequest) {
  const paidAmount = parseDecimal(request.amount) ?? 0n;
  const rate = parseDecimal(request.exchangeRate) ?? 0n;
  return request.splitType === 'BY_ITEM'
    ? calculateItemShares(paidAmount, rate, request.currency, request.items)
    : calculateEqualShares(
        paidAmount,
        rate,
        request.currency,
        request.tripMemberIds,
      );
}

export function formatRequestShareCaption(
  request: ExpenseRequest,
  tripMemberId: string,
) {
  if (request.splitType !== 'BY_ITEM') return null;
  return request.items
    .filter((item) => item.tripMemberIds.includes(tripMemberId))
    .map((item) => item.name)
    .join(', ');
}

import { apiClient } from '@/lib/api';
import {
  expenseResponseSchema,
  type ExpenseResponse,
} from '@/features/expense/expenseSchema';
import type { Currency } from '@/shared/currency';

export type PaymentMethod = 'CASH' | 'CARD' | 'TRAVEL_CARD';
export type ExpenseItemRequest = {
  name: string;
  amount: string;
  discountAmount: string;
  tripMemberIds: string[];
};
type ExpenseRequestBase = {
  name: string;
  currency: Currency;
  paidDate: string;
  paymentMethod: PaymentMethod;
  payerTripMemberId: string;
  amount: string;
  discountAmount: string;
  exchangeRate: string;
};

export type ExpenseRequest = ExpenseRequestBase &
  (
    | { splitType: 'EQUAL'; tripMemberIds: string[]; items?: never }
    | {
        splitType: 'BY_ITEM';
        items: ExpenseItemRequest[];
        tripMemberIds?: never;
      }
  ) &
  (
    | {
        exchangeRateSource: 'AUTO';
        exchangeRateProvider: string;
        exchangeRateBaseDate: string;
      }
    | {
        exchangeRateSource: 'MANUAL';
        exchangeRateProvider?: never;
        exchangeRateBaseDate?: never;
      }
  );

export async function createExpense(
  tripId: string,
  request: ExpenseRequest,
  idempotencyKey: string,
): Promise<ExpenseResponse> {
  const response = await apiClient.post<{ data: unknown }>(
    `/api/v1/trips/${encodeURIComponent(tripId)}/expenses`,
    request,
    { headers: { 'Idempotency-Key': idempotencyKey } },
  );
  return expenseResponseSchema.parse(response.data.data);
}

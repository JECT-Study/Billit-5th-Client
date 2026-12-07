import { apiClient } from '@/lib/api';
import {
  editLockSchema,
  expenseDetailSchema,
  expenseListResponseSchema,
  expenseResponseSchema,
  lockExpirySchema,
  type EditLock,
  type ExpenseDetail,
  type ExpenseListResponse,
  type ExpenseResponse,
  type LockExpiry,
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

type GetExpensesParams = {
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
};

function getExpensesPath(tripId: string) {
  return `/api/v1/trips/${encodeURIComponent(tripId)}/expenses`;
}

function getExpensePath(tripId: string, expenseId: string) {
  return `${getExpensesPath(tripId)}/${encodeURIComponent(expenseId)}`;
}

function getEditLockPath(tripId: string, expenseId: string) {
  return `${getExpensePath(tripId, expenseId)}/edit-lock`;
}

export async function getExpenses(
  tripId: string,
  { fromDate, toDate, page = 0, size = 20 }: GetExpensesParams = {},
): Promise<ExpenseListResponse> {
  const response = await apiClient.get<unknown>(getExpensesPath(tripId), {
    params: {
      ...(fromDate ? { fromDate } : {}),
      ...(toDate ? { toDate } : {}),
      page,
      size,
    },
  });
  return expenseListResponseSchema.parse(response.data);
}

export async function getExpense(
  tripId: string,
  expenseId: string,
): Promise<ExpenseDetail> {
  const response = await apiClient.get<{ data: unknown }>(
    getExpensePath(tripId, expenseId),
  );
  return expenseDetailSchema.parse(response.data.data);
}

// 유효한 잠금이 있으면 본인 잠금이어도 409다.
export async function acquireExpenseEditLock(
  tripId: string,
  expenseId: string,
): Promise<EditLock> {
  const response = await apiClient.post<{ data: unknown }>(
    getEditLockPath(tripId, expenseId),
  );
  return editLockSchema.parse(response.data.data);
}

export async function extendExpenseEditLock(
  tripId: string,
  expenseId: string,
  lockToken: string,
): Promise<LockExpiry> {
  const response = await apiClient.patch<{ data: unknown }>(
    getEditLockPath(tripId, expenseId),
    undefined,
    { headers: { 'X-Lock-Token': lockToken } },
  );
  return lockExpirySchema.parse(response.data.data);
}

export async function releaseExpenseEditLock(
  tripId: string,
  expenseId: string,
  lockToken: string,
): Promise<void> {
  await apiClient.delete(getEditLockPath(tripId, expenseId), {
    headers: { 'X-Lock-Token': lockToken },
  });
}

// 성공하면 서버가 잠금을 해제한다. Idempotency-Key는 쓰지 않는다.
export async function updateExpense(
  tripId: string,
  expenseId: string,
  request: ExpenseRequest,
  lockToken: string,
): Promise<ExpenseDetail> {
  const response = await apiClient.put<{ data: unknown }>(
    getExpensePath(tripId, expenseId),
    request,
    { headers: { 'X-Lock-Token': lockToken } },
  );
  return expenseDetailSchema.parse(response.data.data);
}

export async function deleteExpense(
  tripId: string,
  expenseId: string,
): Promise<void> {
  await apiClient.delete(getExpensePath(tripId, expenseId));
}

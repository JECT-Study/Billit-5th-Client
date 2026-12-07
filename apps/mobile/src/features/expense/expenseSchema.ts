import { z } from 'zod';

import { CURRENCY_CODES } from '@/shared/currency';

// 현재 지출 생성 이후 화면에서 사용하는 응답 필드만 검증한다.
export const expenseResponseSchema = z.object({ expenseId: z.string() });

export type ExpenseResponse = z.infer<typeof expenseResponseSchema>;

const decimalAmountSchema = z.string().regex(/^(0|[1-9]\d*)\.\d{2}$/);

export const expenseSummarySchema = z.object({
  expenseId: z.string(),
  name: z.string(),
  paidDate: z.iso.date(),
  currency: z.enum(CURRENCY_CODES),
  // 할인 후 결제액
  amount: decimalAmountSchema,
  payerTripMemberId: z.string(),
  settlementId: z.string().nullable(),
  isEditLocked: z.boolean(),
});

export const shareSchema = z.object({
  tripMemberId: z.string(),
  amount: decimalAmountSchema,
  amountKrw: decimalAmountSchema,
});

export const expenseItemSchema = z.object({
  expenseItemId: z.string(),
  name: z.string().nullable(),
  // 품목 할인 전 금액
  amount: decimalAmountSchema,
  discountAmount: decimalAmountSchema,
  sortOrder: z.number().int().nonnegative(),
  tripMemberIds: z.array(z.string()),
});

export const expenseDetailSchema = expenseSummarySchema.extend({
  tripId: z.string(),
  splitType: z.enum(['EQUAL', 'BY_ITEM']),
  createdByTripMemberId: z.string(),
  paymentMethod: z.enum(['CARD', 'CASH', 'TRAVEL_CARD']),
  originalAmount: decimalAmountSchema,
  discountAmount: decimalAmountSchema,
  exchangeRate: decimalAmountSchema,
  exchangeRateSource: z.enum(['AUTO', 'MANUAL']),
  exchangeRateProvider: z.string().nullable(),
  exchangeRateBaseDate: z.iso.date().nullable(),
  amountKrw: decimalAmountSchema,
  items: z.array(expenseItemSchema),
  shares: z.array(shareSchema),
});

export const expensePageSchema = z.object({
  page: z.number().int().nonnegative(),
  size: z.number().int().positive(),
  totalElements: z.number().int().nonnegative(),
  hasNext: z.boolean(),
});

export const expenseListResponseSchema = z.object({
  data: z.array(expenseSummarySchema),
  page: expensePageSchema,
});

export const editLockSchema = z.object({
  lockToken: z.uuid(),
  expiresAt: z.iso.datetime({ offset: true }),
});

export const lockExpirySchema = z.object({
  expiresAt: z.iso.datetime({ offset: true }),
});

export type ExpenseSummary = z.infer<typeof expenseSummarySchema>;
export type ExpenseShare = z.infer<typeof shareSchema>;
export type ExpenseItem = z.infer<typeof expenseItemSchema>;
export type ExpenseDetail = z.infer<typeof expenseDetailSchema>;
export type ExpensePage = z.infer<typeof expensePageSchema>;
export type ExpenseListResponse = z.infer<typeof expenseListResponseSchema>;
export type EditLock = z.infer<typeof editLockSchema>;
export type LockExpiry = z.infer<typeof lockExpirySchema>;

import { z } from 'zod';

import { CURRENCY_CODES } from '@/shared/currency';

export const settlementStatusSchema = z.enum([
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELED',
]);

export const settlementMethodSchema = z.enum(['KRW_UNIFIED', 'BY_CURRENCY']);

export const currencyTotalSchema = z.object({
  currency: z.enum(CURRENCY_CODES),
  amount: z.string().regex(/^-?(0|[1-9]\d*)\.\d{2}$/),
});

// TODO: tripName·startDate·endDate는 포함 여부 논의 중(Docs #105)이라 없어도 받는다.
export const settlementStatementSchema = z.object({
  settlementId: z.string(),
  tripId: z.string(),
  status: settlementStatusSchema,
  settlementMethod: settlementMethodSchema,
  expenseCount: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  totals: z.array(currencyTotalSchema),
  tripMemberId: z.string(),
  tripName: z.string().optional().nullable(),
  startDate: z.iso.date().optional().nullable(),
  endDate: z.iso.date().optional().nullable(),
});

export const settlementStatementListResponseSchema = z.object({
  data: z.array(settlementStatementSchema),
  page: z.object({
    page: z.number().int().nonnegative(),
    size: z.number().int().positive().max(100),
    totalElements: z.number().int().nonnegative(),
    hasNext: z.boolean(),
  }),
});

export type SettlementStatus = z.infer<typeof settlementStatusSchema>;
export type SettlementMethod = z.infer<typeof settlementMethodSchema>;
export type CurrencyTotal = z.infer<typeof currencyTotalSchema>;
export type SettlementStatement = z.infer<typeof settlementStatementSchema>;
export type SettlementStatementListResponse = z.infer<
  typeof settlementStatementListResponseSchema
>;

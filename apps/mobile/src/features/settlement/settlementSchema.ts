import { z } from 'zod';

import { CURRENCY_CODES } from '@/shared/currency';

export const preparationSchema = z.object({
  settlementId: z.string(),
  expenseIds: z.array(z.string()),
  lockToken: z.uuid(),
  expiresAt: z.iso.datetime({ offset: true }),
});
export const preparationViewSchema = z.object({
  settlementId: z.string(),
  status: z.literal('DRAFT'),
  expenseIds: z.array(z.string()),
  settlementMethod: z.enum(['KRW_UNIFIED', 'BY_CURRENCY']).nullable(),
  expiresAt: z.iso.datetime({ offset: true }),
  createdAt: z.null(),
});
export const preparationLockExpirySchema = z.object({
  expiresAt: z.iso.datetime({ offset: true }),
});
const totalSchema = z.object({
  currency: z.enum(CURRENCY_CODES),
  amount: z.string(),
  amountKrw: z.string(),
  expenseCount: z.number().int(),
});
export const previewSchema = z.object({
  settlementId: z.string(),
  settlementMethod: z.enum(['KRW_UNIFIED', 'BY_CURRENCY']),
  expenseCount: z.number().int(),
  totals: z.array(totalSchema),
  balances: z.array(
    z.object({
      tripMemberId: z.string(),
      currency: z.enum(CURRENCY_CODES),
      paidAmount: z.string(),
      shareAmount: z.string(),
      balance: z.string(),
      expenses: z.array(
        z.object({
          expenseId: z.string(),
          name: z.string(),
          paidDate: z.iso.date(),
          currency: z.enum(CURRENCY_CODES),
          shareAmount: z.string(),
          shareAmountKrw: z.string(),
          payerTripMemberId: z.string(),
        }),
      ),
      shareDetails: z
        .array(
          z.object({
            currency: z.enum(CURRENCY_CODES),
            shareAmount: z.string(),
            shareAmountKrw: z.string(),
          }),
        )
        .optional(),
    }),
  ),
  transfers: z.array(
    z.object({
      senderTripMemberId: z.string(),
      receiverTripMemberId: z.string(),
      currency: z.enum(CURRENCY_CODES),
      amount: z.string(),
    }),
  ),
});
export const settlementDetailSchema = z.object({
  settlementId: z.string(),
  tripId: z.string(),
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'CANCELED']),
  settlementMethod: z.enum(['KRW_UNIFIED', 'BY_CURRENCY']),
  expenseCount: z.number().int(),
  createdAt: z.iso.datetime({ offset: true }),
  totals: z.array(
    z.object({ currency: z.enum(CURRENCY_CODES), amount: z.string() }),
  ),
  tripMemberIds: z.array(z.string()),
  transfers: z.array(
    z.object({
      transferId: z.string(),
      senderTripMemberId: z.string(),
      receiverTripMemberId: z.string(),
      currency: z.enum(CURRENCY_CODES),
      amount: z.string(),
      receivedAt: z.iso.datetime({ offset: true }).nullable(),
      isReceivable: z.boolean(),
    }),
  ),
});
export type Preparation = z.infer<typeof preparationSchema>;
export type PreparationView = z.infer<typeof preparationViewSchema>;
export type SettlementPreview = z.infer<typeof previewSchema>;
export type SettlementDetail = z.infer<typeof settlementDetailSchema>;

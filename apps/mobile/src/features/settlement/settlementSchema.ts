import { z } from 'zod';

import { tripListPageSchema } from '@/features/trip/list/tripListSchema';
import { participantStatusSchema } from '@/features/trip/tripDetailSchema';
import { CURRENCY_CODES } from '@/shared/currency';

export const settlementStatusSchema = z.enum([
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELED',
]);
export const settlementMethodSchema = z.enum(['KRW_UNIFIED', 'BY_CURRENCY']);
const currencyAmountSchema = z.object({
  currency: z.enum(CURRENCY_CODES),
  amount: z.string(),
});
const balanceSchema = z.object({
  tripMemberId: z.string(),
  currency: z.enum(CURRENCY_CODES),
  paidAmount: z.string(),
  shareAmount: z.string(),
  balance: z.string(),
});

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
  settlementMethod: settlementMethodSchema.nullable(),
  expiresAt: z.iso.datetime({ offset: true }),
  createdAt: z.null(),
});
export const preparationLockExpirySchema = z.object({
  expiresAt: z.iso.datetime({ offset: true }),
});
const totalSchema = currencyAmountSchema.extend({
  amountKrw: z.string(),
  expenseCount: z.number().int(),
});
export const previewSchema = z.object({
  settlementId: z.string(),
  settlementMethod: settlementMethodSchema,
  expenseCount: z.number().int(),
  totals: z.array(totalSchema),
  balances: z.array(
    balanceSchema.extend({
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
const transferSchema = z.object({
  transferId: z.string(),
  senderTripMemberId: z.string(),
  receiverTripMemberId: z.string(),
  currency: z.enum(CURRENCY_CODES),
  amount: z.string(),
  receivedAt: z.iso.datetime({ offset: true }).nullable(),
  isReceivable: z.boolean(),
});
const settlementBaseSchema = z.object({
  settlementId: z.string(),
  tripId: z.string(),
  status: settlementStatusSchema,
  settlementMethod: settlementMethodSchema,
  expenseCount: z.number().int(),
  createdAt: z.iso.datetime({ offset: true }),
  totals: z.array(currencyAmountSchema),
});
export const settlementConfirmationSchema = settlementBaseSchema.extend({
  tripMemberIds: z.array(z.string()),
  transfers: z.array(transferSchema),
});
export const settlementDetailSchema = settlementConfirmationSchema.extend({
  hasDeletedRecords: z.boolean(),
});
export const settlementSummarySchema = settlementBaseSchema.extend({
  mySendTotals: z.array(currencyAmountSchema).nullable(),
});
export const settlementListResponseSchema = z.object({
  data: z.array(settlementSummarySchema),
  page: tripListPageSchema,
});
export const statementSummarySchema = settlementSummarySchema.extend({
  tripName: z.string(),
  tripStartDate: z.iso.date(),
  tripEndDate: z.iso.date(),
  tripMemberId: z.string(),
});
export const statementListResponseSchema = z.object({
  data: z.array(statementSummarySchema),
  page: tripListPageSchema,
});
export const settlementStatementSchema = settlementBaseSchema.extend({
  totals: z.array(
    currencyAmountSchema.extend({ expenseCount: z.number().int() }),
  ),
  tripName: z.string(),
  hasDeletedRecords: z.boolean(),
  tripMemberId: z.string(),
  participants: z.array(
    z.object({
      tripMemberId: z.string(),
      tripNickname: z.string(),
      participantStatus: participantStatusSchema,
    }),
  ),
  balances: z.array(balanceSchema),
  transfers: z.array(transferSchema),
  expenses: z.array(
    z.object({
      expenseId: z.string(),
      name: z.string(),
      paidDate: z.iso.date(),
      paymentMethod: z.enum(['CARD', 'CASH', 'TRAVEL_CARD']),
      currency: z.enum(CURRENCY_CODES),
      exchangeRate: z.string(),
      amount: z.string(),
      shareAmount: z.string(),
      amountKrw: z.string(),
      shareAmountKrw: z.string(),
      payerTripMemberId: z.string(),
    }),
  ),
});
export const settlementCancellationSchema = z.object({
  settlementId: z.string(),
  status: settlementStatusSchema,
});
export const receiptConfirmationSchema = z.object({
  transferId: z.string(),
  receivedAt: z.iso.datetime({ offset: true }),
  settlementId: z.string(),
  status: settlementStatusSchema,
});
export type Preparation = z.infer<typeof preparationSchema>;
export type PreparationView = z.infer<typeof preparationViewSchema>;
export type SettlementPreview = z.infer<typeof previewSchema>;
export type SettlementStatus = z.infer<typeof settlementStatusSchema>;
export type SettlementMethod = z.infer<typeof settlementMethodSchema>;
export type CurrencyAmount = z.infer<typeof currencyAmountSchema>;
export type SettlementTransfer = z.infer<typeof transferSchema>;
export type SettlementConfirmation = z.infer<
  typeof settlementConfirmationSchema
>;
export type SettlementDetail = z.infer<typeof settlementDetailSchema>;
export type SettlementSummary = z.infer<typeof settlementSummarySchema>;
export type SettlementListResponse = z.infer<
  typeof settlementListResponseSchema
>;
export type StatementSummary = z.infer<typeof statementSummarySchema>;
export type StatementListResponse = z.infer<typeof statementListResponseSchema>;
export type SettlementStatement = z.infer<typeof settlementStatementSchema>;
export type SettlementCancellation = z.infer<
  typeof settlementCancellationSchema
>;
export type ReceiptConfirmation = z.infer<typeof receiptConfirmationSchema>;

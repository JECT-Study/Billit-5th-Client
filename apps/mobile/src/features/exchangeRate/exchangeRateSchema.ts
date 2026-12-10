import { z } from 'zod';

import { calculateExchangeRate } from '@/features/exchangeRate/exchangeRateCalculation';

const rateStringSchema = z.string().regex(/^\d+\.\d{2}$/);

export const exchangeRateCurrencySchema = z.enum(['JPY', 'USD', 'EUR', 'CNY']);
export const exchangeMethodSchema = z.enum(['CASH', 'TRAVEL_CARD']);

export const referenceExchangeRateSchema = z.object({
  currency: exchangeRateCurrencySchema,
  rate: rateStringSchema,
  provider: z
    .string()
    .max(50)
    .refine((value) => value.trim().length > 0),
  baseDate: z.iso.date(),
});

export const personalRateSchema = z.object({
  exchangeRateId: z.string(),
  currency: exchangeRateCurrencySchema,
  rate: rateStringSchema,
  exchangeMethod: exchangeMethodSchema,
  exchangeDate: z.iso.date(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const exchangeRateInputSchema = z.object({
  currency: exchangeRateCurrencySchema,
  rate: z
    .string()
    .regex(/^(0|[1-9]\d{0,9})\.\d{2}$/)
    .refine((value) => /[1-9]/.test(value)),
  exchangeMethod: exchangeMethodSchema,
  exchangeDate: z.iso.date(),
});

const amountInputSchema = z.string().regex(/^\d+(\.\d{1,2})?$/);

export const exchangeRateFormSchema = z
  .object({
    currency: exchangeRateCurrencySchema,
    exchangeMethod: exchangeMethodSchema,
    exchangeDate: z.iso.date(),
    foreignAmount: amountInputSchema,
    krwAmount: amountInputSchema,
  })
  .refine(
    (value) =>
      calculateExchangeRate(value.krwAmount, value.foreignAmount) !== null,
    { path: ['krwAmount'] },
  );

export const exchangeRateListQuerySchema = z.object({
  currency: exchangeRateCurrencySchema.optional(),
  exchangeDate: z.iso.date().optional(),
  page: z.number().int().nonnegative().default(0),
  size: z.number().int().min(1).max(100).default(20),
});

export const exchangeRateListResponseSchema = z.object({
  data: z.array(personalRateSchema),
  page: z.object({
    page: z.number().int().nonnegative(),
    size: z.number().int().positive().max(100),
    totalElements: z.number().int().nonnegative(),
    hasNext: z.boolean(),
  }),
});

export type ExchangeRateCurrency = z.infer<typeof exchangeRateCurrencySchema>;
export type ExchangeMethod = z.infer<typeof exchangeMethodSchema>;
export type ReferenceExchangeRate = z.infer<typeof referenceExchangeRateSchema>;
export type PersonalRate = z.infer<typeof personalRateSchema>;
export type ExchangeRateInput = z.infer<typeof exchangeRateInputSchema>;
export type ExchangeRateForm = z.infer<typeof exchangeRateFormSchema>;
export type ExchangeRateListQuery = z.input<typeof exchangeRateListQuerySchema>;
export type ExchangeRateListResponse = z.infer<
  typeof exchangeRateListResponseSchema
>;

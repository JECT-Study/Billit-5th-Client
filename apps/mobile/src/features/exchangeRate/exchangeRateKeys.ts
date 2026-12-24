import type {
  ExchangeRateCurrency,
  ExchangeRateListQuery,
} from '@/features/exchangeRate/exchangeRateSchema';
import type { Currency } from '@/shared/currency';

export type ExchangeRateListFilter = Pick<
  ExchangeRateListQuery,
  'currency' | 'exchangeDate'
>;

export const exchangeRateKeys = {
  reference: (currency: Currency | undefined, paidDate: string) =>
    ['reference-exchange-rate', currency, paidDate] as const,
  all: (tripId: string) => ['exchange-rates', tripId] as const,
  list: (tripId: string, filter: ExchangeRateListFilter = {}) =>
    [
      ...exchangeRateKeys.all(tripId),
      'list',
      filter.currency ?? 'ALL',
      filter.exchangeDate ?? 'ALL',
    ] as const,
  defaultRate: (tripId: string, currency: ExchangeRateCurrency | undefined) =>
    [...exchangeRateKeys.all(tripId), 'default', currency] as const,
};

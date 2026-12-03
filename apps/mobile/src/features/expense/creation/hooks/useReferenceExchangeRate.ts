import { useQuery } from '@tanstack/react-query';

import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import type { ExchangeRateCurrency } from '@/features/exchangeRate/exchangeRateSchema';
import { getReferenceExchangeRate } from '@/features/exchangeRate/services/exchangeRateApi';
import type { Currency } from '@/shared/currency';

export function useReferenceExchangeRate(
  currency: Currency | undefined,
  paidDate: string,
  isEnabled: boolean,
) {
  return useQuery({
    queryKey: exchangeRateKeys.reference(currency, paidDate),
    queryFn: () =>
      getReferenceExchangeRate(currency as ExchangeRateCurrency, paidDate),
    enabled: isEnabled,
    retry: false,
  });
}

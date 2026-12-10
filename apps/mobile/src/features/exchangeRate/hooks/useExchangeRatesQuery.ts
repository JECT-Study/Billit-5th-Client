import { useInfiniteQuery } from '@tanstack/react-query';

import {
  exchangeRateKeys,
  type ExchangeRateListFilter,
} from '@/features/exchangeRate/exchangeRateKeys';
import { getExchangeRates } from '@/features/exchangeRate/services/exchangeRateApi';

const exchangeRatePageSize = 20;

export function useExchangeRatesQuery(
  tripId: string,
  filter: ExchangeRateListFilter = {},
) {
  return useInfiniteQuery({
    queryKey: exchangeRateKeys.list(tripId, filter),
    queryFn: ({ pageParam }) =>
      getExchangeRates(tripId, {
        ...filter,
        page: pageParam,
        size: exchangeRatePageSize,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.page.hasNext ? lastPage.page.page + 1 : undefined,
  });
}

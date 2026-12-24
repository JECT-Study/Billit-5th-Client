import { infiniteQueryOptions, useInfiniteQuery } from '@tanstack/react-query';

import {
  exchangeRateKeys,
  type ExchangeRateListFilter,
} from '@/features/exchangeRate/exchangeRateKeys';
import { getExchangeRates } from '@/features/exchangeRate/services/exchangeRateApi';

const exchangeRatePageSize = 20;

// 여행 목록에서 미리 받아 둔 환율 목록을 화면이 열릴 때 다시 요청하지 않도록, 이 시간 동안은 새 값으로 본다.
export const EXCHANGE_RATES_STALE_TIME = 5 * 1000;

// 화면과 미리 불러오기가 같은 설정을 쓰도록 한곳에 둔다.
export function exchangeRatesQueryOptions(
  tripId: string,
  filter: ExchangeRateListFilter = {},
) {
  return infiniteQueryOptions({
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

export function useExchangeRatesQuery(
  tripId: string,
  filter: ExchangeRateListFilter = {},
  { staleTime = 0 }: { staleTime?: number } = {},
) {
  return useInfiniteQuery({
    ...exchangeRatesQueryOptions(tripId, filter),
    staleTime,
  });
}

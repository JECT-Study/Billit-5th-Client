import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import {
  EXCHANGE_RATES_STALE_TIME,
  exchangeRatesQueryOptions,
} from '@/features/exchangeRate/hooks/useExchangeRatesQuery';
import { usePrefetchTrip } from '@/features/trip/hooks/usePrefetchTrip';

function ignore() {
  // 에러를 일부러 무시한다. 환율 관리 화면이 다시 요청하고 안내한다.
}

/**
 * 여행 행을 누르는 순간(손을 떼기 전) 그 여행의 환율 목록과 여행 정보를 미리 받아 둔다.
 * 같은 쿼리 키라서 환율 관리 화면은 진행 중이거나 받아 둔 요청을 그대로 쓴다.
 */
export function usePrefetchExchangeRates() {
  const queryClient = useQueryClient();
  const prefetchTrip = usePrefetchTrip();

  return useCallback(
    (tripId: string) => {
      queryClient
        .prefetchInfiniteQuery({
          ...exchangeRatesQueryOptions(tripId),
          staleTime: EXCHANGE_RATES_STALE_TIME,
        })
        .catch(ignore);
      prefetchTrip(tripId);
    },
    [queryClient, prefetchTrip],
  );
}

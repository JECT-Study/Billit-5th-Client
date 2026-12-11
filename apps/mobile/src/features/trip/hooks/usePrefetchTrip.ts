import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { prefetchTripExpenses } from '@/features/expense/list/hooks/usePrefetchTripExpenses';
import { TRIP_DETAIL_STALE_TIME } from '@/features/trip/hooks/useTripQuery';
import { getTrip } from '@/features/trip/services/tripApi';
import { tripKeys } from '@/features/trip/tripKeys';

function ignore() {
  // 에러를 일부러 무시한다. 화면이 다시 요청하고 안내한다.
}

// 여행 상세만 미리 받는다. 같은 쿼리 키라서 화면은 진행 중이거나 받아 둔 요청을 그대로 쓴다.
export function prefetchTripDetail(queryClient: QueryClient, tripId: string) {
  queryClient
    .prefetchQuery({
      queryKey: tripKeys.detail(tripId),
      queryFn: () => getTrip(tripId),
      staleTime: TRIP_DETAIL_STALE_TIME,
    })
    .catch(ignore);
}

/**
 * 여행 카드나 행을 누르는 순간(손을 떼기 전) 여행방 상세에 필요한 여행 정보와 지출 목록을 미리 받아 둔다.
 */
export function usePrefetchTrip() {
  const queryClient = useQueryClient();

  return useCallback(
    (tripId: string) => {
      prefetchTripDetail(queryClient, tripId);
      prefetchTripExpenses(queryClient, tripId);
    },
    [queryClient],
  );
}

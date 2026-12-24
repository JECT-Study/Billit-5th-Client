import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { prefetchTripExpenseList } from '@/features/expense/list/hooks/usePrefetchTripExpenses';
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
 * 여행 카드나 행을 누르는 순간(손을 떼기 전) 여행 정보와 지출 목록 첫 페이지를 미리 받아 둔다.
 * 스크롤하려고 손가락만 대도 불리므로, 전체 지출을 받는 날짜 목록은 여행방 상세가 열릴 때 받는다.
 */
export function usePrefetchTrip() {
  const queryClient = useQueryClient();

  return useCallback(
    (tripId: string) => {
      prefetchTripDetail(queryClient, tripId);
      prefetchTripExpenseList(queryClient, tripId);
    },
    [queryClient],
  );
}

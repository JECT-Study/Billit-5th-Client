import type { InfiniteData, QueryClient } from '@tanstack/react-query';

import type { TripListResponse } from '@/features/trip/list/tripListSchema';
import { tripKeys } from '@/features/trip/tripKeys';

type SkeletonCounts = {
  emptyCount: number;
  memberCount: number;
  isAdmin: boolean;
};

const DEFAULT_COUNTS: SkeletonCounts = {
  emptyCount: 3,
  memberCount: 2,
  isAdmin: true,
};

// 상세를 불러오기 전에 여행 목록 캐시의 인원과 역할로 스켈레톤 모양을 맞춘다.
export function getParticipantSkeletonCounts(
  queryClient: Pick<QueryClient, 'getQueriesData'>,
  tripId: string,
): SkeletonCounts {
  for (const [, data] of queryClient.getQueriesData<
    InfiniteData<TripListResponse>
  >({ queryKey: tripKeys.lists() })) {
    for (const page of data?.pages ?? []) {
      const trip = page.data.find((item) => item.tripId === tripId);
      if (trip) {
        return {
          emptyCount: Math.max(
            0,
            trip.memberCapacity - trip.registeredMemberCount,
          ),
          memberCount: trip.registeredMemberCount,
          isAdmin: trip.myRole === 'ADMIN',
        };
      }
    }
  }
  return DEFAULT_COUNTS;
}

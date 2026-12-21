import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import { tripKeys } from '@/features/trip/tripKeys';

// 여행 키 아래에 두어, 여행 삭제처럼 tripKeys.all을 지우는 흐름에서 정산 캐시도 함께 지운다.
export const settlementKeys = {
  all: [...tripKeys.all, 'settlements'] as const,
  lists: () => [...settlementKeys.all, 'list'] as const,
  list: (tripId: string, status?: SettlementStatus) =>
    [...settlementKeys.lists(), tripId, status ?? 'ALL'] as const,
  myLists: () => [...settlementKeys.all, 'my-list'] as const,
  myList: (tripId: string, status?: SettlementStatus) =>
    [...settlementKeys.myLists(), tripId, status ?? 'ALL'] as const,
  myTrips: () => [...settlementKeys.myLists(), 'trips'] as const,
  detail: (tripId: string, settlementId: string) =>
    [...settlementKeys.all, 'detail', tripId, settlementId] as const,
  statements: (tripId: string, settlementId: string) =>
    [...settlementKeys.all, 'statement', tripId, settlementId] as const,
  statement: (tripId: string, settlementId: string, tripMemberId: string) =>
    [...settlementKeys.statements(tripId, settlementId), tripMemberId] as const,
  myStatement: (settlementId: string) =>
    [...settlementKeys.all, 'my-statement', settlementId] as const,
};

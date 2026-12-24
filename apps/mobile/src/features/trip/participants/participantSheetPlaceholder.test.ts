import { getParticipantSkeletonCounts } from './participantSheetPlaceholder';

type CachedTrip = {
  tripId: string;
  memberCapacity: number;
  registeredMemberCount: number;
  myRole: 'ADMIN' | 'MEMBER';
};

function clientWith(trips: CachedTrip[]) {
  return {
    getQueriesData: () => [[['trips'], { pages: [{ data: trips }] }]],
  } as never;
}

describe('참여 현황 스켈레톤 모양', () => {
  it('여행 목록 캐시의 인원과 역할로 빈 자리, 참여 인원, 방장 여부를 맞춘다', () => {
    const client = clientWith([
      {
        tripId: '1',
        memberCapacity: 6,
        registeredMemberCount: 2,
        myRole: 'MEMBER',
      },
    ]);
    expect(getParticipantSkeletonCounts(client, '1')).toEqual({
      emptyCount: 4,
      memberCount: 2,
      isAdmin: false,
    });
  });

  it('캐시에 없으면 기본 모양을 쓴다', () => {
    expect(getParticipantSkeletonCounts(clientWith([]), '1')).toEqual({
      emptyCount: 3,
      memberCount: 2,
      isAdmin: true,
    });
  });
});

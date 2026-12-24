import { groupStatementsByTrip } from '@/features/settlement/list/settlementTripList';
import type { StatementSummary } from '@/features/settlement/settlementSchema';

function createStatement(
  settlementId: string,
  tripId: string,
  tripName: string,
): StatementSummary {
  return {
    settlementId,
    tripId,
    tripName,
    tripStartDate: '2026-11-01',
    tripEndDate: '2026-11-05',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    expenseCount: 1,
    createdAt: '2026-11-05T03:04:00Z',
    totals: [],
    tripMemberId: '11',
    mySendTotals: null,
  };
}

describe('groupStatementsByTrip', () => {
  it('여러 페이지에 걸친 같은 여행의 정산을 여행 1개로 묶는다', () => {
    const firstPage = [
      createStatement('903', 'osaka', '오사카 여행'),
      createStatement('902', 'osaka', '오사카 여행'),
    ];
    const secondPage = [createStatement('901', 'osaka', '오사카 여행')];

    expect(groupStatementsByTrip([...firstPage, ...secondPage])).toEqual([
      {
        tripId: 'osaka',
        name: '오사카 여행',
        startDate: '2026-11-01',
        endDate: '2026-11-05',
      },
    ]);
  });

  it('여행이 처음 나온 순서를 유지한다', () => {
    const trips = groupStatementsByTrip([
      createStatement('905', 'tokyo', '도쿄 여행'),
      createStatement('904', 'osaka', '오사카 여행'),
      createStatement('903', 'tokyo', '도쿄 여행'),
      createStatement('902', 'paris', '파리 여행'),
      createStatement('901', 'osaka', '오사카 여행'),
    ]);

    expect(trips.map((trip) => trip.tripId)).toEqual([
      'tokyo',
      'osaka',
      'paris',
    ]);
  });

  it('정산이 없으면 빈 목록을 반환한다', () => {
    expect(groupStatementsByTrip([])).toEqual([]);
  });
});

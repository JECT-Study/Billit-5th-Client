import { groupSettlementsByDate } from '@/features/settlement/list/settlementList';
import type { SettlementSummary } from '@/features/settlement/settlementSchema';

// 한국 시간 자정 전후 묶음을 검증하려고 기기 시간대를 고정한다.
process.env.TZ = 'Asia/Seoul';

function summary(settlementId: string, createdAt: string): SettlementSummary {
  return {
    settlementId,
    tripId: 'trip-1',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    expenseCount: 1,
    createdAt,
    totals: [{ currency: 'KRW', amount: '1000.00' }],
    mySendTotals: [],
  };
}

function toIds(groups: ReturnType<typeof groupSettlementsByDate>) {
  return groups.map((group) => ({
    date: group.date,
    ids: group.settlements.map((item) => item.settlementId),
  }));
}

describe('groupSettlementsByDate', () => {
  it('같은 날짜의 정산 여러 건을 받은 순서대로 한 묶음에 넣는다', () => {
    const groups = groupSettlementsByDate([
      summary('3', '2026-10-18T09:00:00Z'),
      summary('2', '2026-10-18T05:00:00Z'),
      summary('1', '2026-10-17T05:00:00Z'),
    ]);
    expect(toIds(groups)).toEqual([
      { date: '2026-10-18', ids: ['3', '2'] },
      { date: '2026-10-17', ids: ['1'] },
    ]);
    expect(groups[0]?.title).toBe('2026.10.18 (일)');
  });

  it('다음 페이지 첫 항목이 이전 마지막 묶음과 같은 날짜면 그 묶음에 이어 붙인다', () => {
    const firstPage = [
      summary('4', '2026-10-19T01:00:00Z'),
      summary('3', '2026-10-18T09:00:00Z'),
    ];
    const secondPage = [
      summary('2', '2026-10-18T05:00:00Z'),
      summary('1', '2026-10-17T05:00:00Z'),
    ];
    expect(
      toIds(groupSettlementsByDate([...firstPage, ...secondPage])),
    ).toEqual([
      { date: '2026-10-19', ids: ['4'] },
      { date: '2026-10-18', ids: ['3', '2'] },
      { date: '2026-10-17', ids: ['1'] },
    ]);
  });

  it('UTC 날짜가 아니라 한국 시간 날짜로 묶는다', () => {
    const groups = groupSettlementsByDate([
      summary('3', '2026-10-17T15:00:00Z'),
      summary('2', '2026-10-17T14:59:59Z'),
      summary('1', '2026-10-17T01:00:00Z'),
    ]);
    expect(toIds(groups)).toEqual([
      { date: '2026-10-18', ids: ['3'] },
      { date: '2026-10-17', ids: ['2', '1'] },
    ]);
  });

  it('빈 배열이면 묶음이 없다', () => {
    expect(groupSettlementsByDate([])).toEqual([]);
  });
});

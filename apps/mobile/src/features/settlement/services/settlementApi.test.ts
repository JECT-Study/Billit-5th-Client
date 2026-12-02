import {
  EMPTY_SETTLEMENT_STATEMENTS_FIXTURE,
  MY_SETTLEMENT_STATEMENTS_FIXTURE,
} from '@/features/settlement/services/mySettlementStatementsFixture';
import {
  getMySettlementStatements,
  toMySettlementStatementsResponse,
} from '@/features/settlement/services/settlementApi';

const mockApiState = { isEnabled: false };

jest.mock('@/lib/mockApi', () => ({
  get isMockApiEnabled() {
    return mockApiState.isEnabled;
  },
}));

describe('getMySettlementStatements', () => {
  it('목 설정이 꺼져 있으면 빈 목록을 돌려준다', async () => {
    mockApiState.isEnabled = false;

    await expect(getMySettlementStatements({})).resolves.toEqual({
      data: [],
      page: { page: 0, size: 20, totalElements: 0, hasNext: false },
    });
  });

  it('목 설정이 켜져 있으면 fixture를 돌려준다', async () => {
    mockApiState.isEnabled = true;

    const response = await getMySettlementStatements({});

    expect(response.data).toHaveLength(MY_SETTLEMENT_STATEMENTS_FIXTURE.length);
  });
});

describe('toMySettlementStatementsResponse', () => {
  it('status가 없으면 전체를 받은 순서 그대로 돌려준다', () => {
    const response = toMySettlementStatementsResponse(
      MY_SETTLEMENT_STATEMENTS_FIXTURE,
      {},
    );

    expect(response.data.map((statement) => statement.settlementId)).toEqual(
      MY_SETTLEMENT_STATEMENTS_FIXTURE.map(
        (statement) => statement.settlementId,
      ),
    );
    expect(response.page).toEqual({
      page: 0,
      size: 20,
      totalElements: MY_SETTLEMENT_STATEMENTS_FIXTURE.length,
      hasNext: false,
    });
  });

  it('status에 맞는 정산만 돌려준다', () => {
    const response = toMySettlementStatementsResponse(
      MY_SETTLEMENT_STATEMENTS_FIXTURE,
      { status: 'CANCELED' },
    );

    expect(response.data.length).toBeGreaterThan(0);
    expect(response.data.every((item) => item.status === 'CANCELED')).toBe(
      true,
    );
  });

  it('page와 size로 나누고 남은 정산이 있으면 hasNext가 true다', () => {
    const first = toMySettlementStatementsResponse(
      MY_SETTLEMENT_STATEMENTS_FIXTURE,
      { page: 0, size: 3 },
    );
    const second = toMySettlementStatementsResponse(
      MY_SETTLEMENT_STATEMENTS_FIXTURE,
      { page: 1, size: 3 },
    );

    expect(first.data).toHaveLength(3);
    expect(first.page.hasNext).toBe(true);
    expect(second.data).toHaveLength(
      MY_SETTLEMENT_STATEMENTS_FIXTURE.length - 3,
    );
    expect(second.page.hasNext).toBe(false);
  });

  it('빈 목록은 빈 응답이 된다', () => {
    expect(
      toMySettlementStatementsResponse(EMPTY_SETTLEMENT_STATEMENTS_FIXTURE, {}),
    ).toMatchObject({ data: [], page: { totalElements: 0, hasNext: false } });
  });
});

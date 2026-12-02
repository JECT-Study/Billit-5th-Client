import {
  CANCELED_STATEMENT,
  EMPTY_SETTLEMENT_STATEMENTS_FIXTURE,
  KRW_UNIFIED_STATEMENT,
  MULTI_FOREIGN_STATEMENT,
  NO_AMOUNT_STATEMENT,
  NO_TRIP_INFO_STATEMENT,
  SINGLE_FOREIGN_STATEMENT,
} from '@/features/settlement/services/mySettlementStatementsFixture';
import { toSettlementStatementRow } from '@/features/settlement/settlementStatementRow';

describe('toSettlementStatementRow', () => {
  it('원화 통합 정산은 원화 총액 하나만 보여준다', () => {
    expect(toSettlementStatementRow(KRW_UNIFIED_STATEMENT)).toEqual({
      id: 'settlement-krw-unified',
      tripName: '제주도 주말 여행',
      period: '2026.11.20~2026.11.22',
      primaryAmount: '128,000원',
      krwAmount: undefined,
      status: 'IN_PROGRESS',
    });
  });

  it('통화별 정산은 외화 총액을 크게, 원화 총액을 작게 보여준다', () => {
    expect(toSettlementStatementRow(SINGLE_FOREIGN_STATEMENT)).toMatchObject({
      primaryAmount: '$4',
      krwAmount: '6,000원',
    });
  });

  it('외화가 여러 개면 첫 외화만 보여준다', () => {
    expect(toSettlementStatementRow(MULTI_FOREIGN_STATEMENT)).toMatchObject({
      primaryAmount: '€250.50',
      krwAmount: '35,000원',
      status: 'COMPLETED',
    });
  });

  it('원화 총액이 없는 통화별 정산은 작은 금액을 비운다', () => {
    expect(toSettlementStatementRow(CANCELED_STATEMENT)).toMatchObject({
      primaryAmount: '¥8,000',
      krwAmount: undefined,
      status: 'CANCELED',
    });
  });

  it('여행명과 기간이 없으면 비워 둔다', () => {
    expect(toSettlementStatementRow(NO_TRIP_INFO_STATEMENT)).toMatchObject({
      tripName: undefined,
      period: undefined,
      primaryAmount: '42,000원',
    });
  });

  it('기간이 한쪽만 있으면 기간을 비운다', () => {
    expect(
      toSettlementStatementRow({
        ...KRW_UNIFIED_STATEMENT,
        endDate: null,
      }).period,
    ).toBe(undefined);
  });

  it('총액이 없으면 금액을 모두 비운다', () => {
    const row = toSettlementStatementRow(NO_AMOUNT_STATEMENT);

    expect(row.primaryAmount).toBeUndefined();
    expect(row.krwAmount).toBeUndefined();
  });

  it('빈 목록은 빈 행 목록이 된다', () => {
    expect(
      EMPTY_SETTLEMENT_STATEMENTS_FIXTURE.map(toSettlementStatementRow),
    ).toEqual([]);
  });
});

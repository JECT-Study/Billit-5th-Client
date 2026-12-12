import {
  formatCurrencyAmounts,
  formatSettlementDateLabel,
  formatSettlementTitle,
  getSettlementLocalDate,
  SETTLEMENT_STATUS_LABELS,
} from '@/features/settlement/settlementDisplay';

// 기기 시간대 변환을 검증하려고 한국 시간대로 고정한다.
process.env.TZ = 'Asia/Seoul';

describe('SETTLEMENT_STATUS_LABELS', () => {
  it('상태마다 라벨이 있다', () => {
    expect(SETTLEMENT_STATUS_LABELS).toEqual({
      IN_PROGRESS: '정산중',
      COMPLETED: '정산완료',
      CANCELED: '취소됨',
    });
  });
});

describe('formatCurrencyAmounts', () => {
  it('원화는 구분자와 원을 붙이고 0인 소수점을 버린다', () => {
    expect(
      formatCurrencyAmounts([{ currency: 'KRW', amount: '6789000.00' }]),
    ).toEqual(['6,789,000원']);
  });

  it('외화는 통화 기호를 붙여 통화마다 한 줄씩 만든다', () => {
    expect(
      formatCurrencyAmounts([
        { currency: 'JPY', amount: '1000.00' },
        { currency: 'USD', amount: '88.00' },
        { currency: 'EUR', amount: '12.50' },
      ]),
    ).toEqual(['¥1,000', '$88', '€12.50']);
  });

  it('빈 배열이면 0원 한 줄이다', () => {
    expect(formatCurrencyAmounts([])).toEqual(['0원']);
  });
});

describe('날짜 표시', () => {
  it('UTC 시각을 기기 시간대 날짜로 바꿔 요일과 함께 보여준다', () => {
    expect(formatSettlementDateLabel('2026-10-18T03:00:00Z')).toBe(
      '2026.10.18 (일)',
    );
  });

  it('한국 시간 자정을 넘긴 UTC 시각은 다음 날짜로 보여준다', () => {
    expect(formatSettlementDateLabel('2026-10-17T15:00:00Z')).toBe(
      '2026.10.18 (일)',
    );
    expect(formatSettlementDateLabel('2026-10-17T14:59:59Z')).toBe(
      '2026.10.17 (토)',
    );
    expect(getSettlementLocalDate('2026-10-17T15:00:00Z')).toBe('2026-10-18');
  });

  it('정산서 제목은 MM/DD 정산서다', () => {
    expect(formatSettlementTitle('2026-08-02T16:00:00Z')).toBe('08/03 정산서');
  });
});

import {
  formatAppliedExchangeRate,
  formatExchangeRateBasis,
  formatExchangeRateProvider,
  formatExpenseKrwAmount,
  formatExpenseMemberName,
  formatExpenseItemName,
  formatExpenseShareCaption,
  getExpenseItemNetAmount,
} from './expenseDetailDisplay';
import type { Participant } from '@/features/trip/tripDetailSchema';
import {
  MOCK_AUTO_EXPENSE,
  MOCK_KRW_EXPENSE,
  MOCK_MANUAL_EXPENSE,
} from '@/mocks/expenseApiMock';

const autoRate = {
  currency: 'USD',
  exchangeRateSource: 'AUTO',
  exchangeRateProvider: 'ECB',
  exchangeRateBaseDate: '2026-11-12',
} as const;

it('자동 환율은 기관, 자동, 고시 날짜를 표시한다', () => {
  expect(formatExchangeRateBasis(autoRate)).toBe(
    '유럽중앙은행 기준환율 (자동, 2026.11.12)',
  );
});

it('표시 이름이 없는 기관은 받은 이름을 그대로 쓴다', () => {
  expect(formatExchangeRateProvider('하나은행')).toBe('하나은행');
  expect(
    formatExchangeRateBasis({ ...autoRate, exchangeRateProvider: '하나은행' }),
  ).toBe('하나은행 기준환율 (자동, 2026.11.12)');
});

it('자동 환율인데 출처가 비어 있으면 빈 부분만 뺀다', () => {
  expect(
    formatExchangeRateBasis({
      ...autoRate,
      exchangeRateProvider: null,
      exchangeRateBaseDate: null,
    }),
  ).toBe('기준환율 (자동)');
});

it('직접 입력 환율과 원화 지출 문구', () => {
  expect(formatExchangeRateBasis(MOCK_MANUAL_EXPENSE)).toBe('사용자 등록 기준');
  expect(formatExchangeRateBasis(MOCK_KRW_EXPENSE)).toBe('원화 기준');
  expect(formatExchangeRateBasis(MOCK_AUTO_EXPENSE)).toMatch(
    /^유럽중앙은행 기준환율 \(자동, \d{4}\.\d{2}\.\d{2}\)$/,
  );
});

it('원화 금액은 소수점 아래가 0이면 정수로 보여준다', () => {
  expect(formatExpenseKrwAmount('42000.00')).toBe('42,000원');
  expect(formatExpenseKrwAmount('13066.67')).toBe('13,066.67원');
});

it('적용 환율은 1 단위 통화 기준으로 보여준다', () => {
  expect(formatAppliedExchangeRate('USD', '10000.00')).toBe('$1 = 10,000원');
  expect(formatAppliedExchangeRate('EUR', '1462.65')).toBe('€1 = 1,462.65원');
  expect(formatAppliedExchangeRate('JPY', '9.12')).toBe('¥1 = 9.12원');
});

describe('formatExpenseMemberName', () => {
  const participants: Participant[] = [
    {
      tripMemberId: '201',
      memberId: '1',
      tripNickname: '김예은',
      role: 'ADMIN',
      participantStatus: 'MEMBER',
      shareAmountKrw: '0.00',
    },
    {
      tripMemberId: '202',
      memberId: '2',
      tripNickname: '나간 친구',
      role: 'MEMBER',
      participantStatus: 'LEFT',
      shareAmountKrw: '0.00',
    },
    {
      tripMemberId: '203',
      memberId: null,
      tripNickname: '탈퇴한 사용자 1',
      role: 'MEMBER',
      participantStatus: 'WITHDRAWN',
      shareAmountKrw: '0.00',
    },
  ];

  it('내 이름에는 (나)를 붙인다', () => {
    expect(formatExpenseMemberName(participants, '201', '1')).toBe(
      '김예은 (나)',
    );
    expect(formatExpenseMemberName(participants, '201', '2')).toBe('김예은');
  });

  it('나간 사용자는 닉네임 뒤에 표시를 붙이고, 탈퇴한 사용자는 서버 닉네임을 그대로 쓴다', () => {
    expect(formatExpenseMemberName(participants, '202', '1')).toBe(
      '나간 친구 (나간 사용자)',
    );
    expect(formatExpenseMemberName(participants, '203', null)).toBe(
      '탈퇴한 사용자 1',
    );
  });

  it('참여자 목록에 없으면 대체 이름을 쓴다', () => {
    expect(formatExpenseMemberName(participants, '999', '1')).toBe(
      '알 수 없는 참여자',
    );
  });
});

describe('formatExpenseShareCaption', () => {
  const item = {
    expenseItemId: '701',
    name: '맥주',
    amount: '12.00',
    discountAmount: '0.00',
    sortOrder: 0,
    tripMemberIds: ['201', '202'],
  };
  const byItem = {
    name: '저녁',
    splitType: 'BY_ITEM' as const,
    items: [
      item,
      { ...item, expenseItemId: '702', name: '감자튀김', sortOrder: 1 },
      {
        ...item,
        expenseItemId: '703',
        name: '콜라',
        sortOrder: 2,
        tripMemberIds: ['203'],
      },
    ],
  };

  it('전체 1/N 지출은 지출명을 보여준다', () => {
    expect(
      formatExpenseShareCaption({ ...MOCK_AUTO_EXPENSE, name: '택시' }, '201'),
    ).toBe('택시');
  });

  it('품목별 지출은 그 참여자가 부담하는 품목명을 순서대로 보여준다', () => {
    expect(formatExpenseShareCaption(byItem, '201')).toBe('맥주, 감자튀김');
    expect(formatExpenseShareCaption(byItem, '203')).toBe('콜라');
  });

  it('이름 없는 품목은 빼고, 남는 품목명이 없으면 지출명을 보여준다', () => {
    const unnamed = {
      ...byItem,
      items: [{ ...item, name: null }],
    };
    expect(formatExpenseShareCaption(unnamed, '201')).toBe('저녁');
  });
});

describe('품목 표시', () => {
  it('품목 금액은 품목 할인을 뺀 금액이다', () => {
    expect(
      getExpenseItemNetAmount({ amount: '12.50', discountAmount: '2.75' }),
    ).toBe('9.75');
    expect(
      getExpenseItemNetAmount({ amount: '3000.00', discountAmount: '0.00' }),
    ).toBe('3000.00');
  });

  it('이름 없는 품목은 대체 이름을 쓴다', () => {
    expect(formatExpenseItemName({ name: '맥주' })).toBe('맥주');
    expect(formatExpenseItemName({ name: null })).toBe('이름 없는 품목');
  });
});

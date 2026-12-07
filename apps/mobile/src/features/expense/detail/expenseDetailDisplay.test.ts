import {
  formatAppliedExchangeRate,
  formatExchangeRateBasis,
  formatExchangeRateProvider,
  formatExpenseKrwAmount,
  formatExpenseMemberName,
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

  it('나간 회원과 탈퇴 회원은 닉네임 대신 상태 문구로 보여준다', () => {
    expect(formatExpenseMemberName(participants, '202', '1')).toBe(
      '나간 사용자',
    );
    expect(formatExpenseMemberName(participants, '203', null)).toBe(
      '탈퇴한 사용자',
    );
  });

  it('참여자 목록에 없으면 대체 이름을 쓴다', () => {
    expect(formatExpenseMemberName(participants, '999', '1')).toBe(
      '알 수 없는 참여자',
    );
  });
});

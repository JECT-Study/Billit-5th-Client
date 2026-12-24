import {
  canUsePersonalExchangeRate,
  selectDefaultExchangeRate,
} from '@/features/exchangeRate/exchangeRateCalculation';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';

function record(overrides: Partial<PersonalRate>): PersonalRate {
  return {
    exchangeRateId: '1',
    currency: 'JPY',
    rate: '9.00',
    exchangeMethod: 'CASH',
    exchangeDate: '2026-11-05',
    createdAt: '2026-11-05T03:00:00Z',
    ...overrides,
  };
}

const paidDate = '2026-11-05';

const sameDateRecords = [
  record({
    exchangeRateId: '1',
    rate: '9.10',
    createdAt: '2026-11-05T01:00:00Z',
  }),
  record({
    exchangeRateId: '2',
    rate: '9.20',
    exchangeMethod: 'TRAVEL_CARD',
    createdAt: '2026-11-05T02:00:00Z',
  }),
  record({
    exchangeRateId: '3',
    rate: '9.90',
    exchangeDate: '2026-11-04',
    createdAt: '2026-11-06T00:00:00Z',
  }),
  record({ exchangeRateId: '4', currency: 'USD', rate: '1450.00' }),
];

const otherDateRecords = [
  record({
    exchangeRateId: '1',
    rate: '9.10',
    exchangeDate: '2026-11-03',
    createdAt: '2026-11-03T00:00:00Z',
  }),
  record({
    exchangeRateId: '2',
    rate: '9.30',
    exchangeMethod: 'TRAVEL_CARD',
    exchangeDate: '2026-11-04',
    createdAt: '2026-11-04T00:00:00Z',
  }),
  record({
    exchangeRateId: '3',
    currency: 'USD',
    rate: '1450.00',
    createdAt: '2026-11-07T00:00:00Z',
  }),
];

const payers = [
  { label: '본인', isPayerMe: true },
  { label: '타인', isPayerMe: false },
];
const methods = [
  { label: '현금', paymentMethod: 'CASH' },
  { label: '트래블카드', paymentMethod: 'TRAVEL_CARD' },
  { label: '카드', paymentMethod: 'CARD' },
] as const;
const histories = [
  { label: '같은 결제일 기록 있음', records: sameDateRecords, expected: '2' },
  { label: '다른 날짜 기록만 있음', records: otherDateRecords, expected: '2' },
  { label: '기록 없음', records: [], expected: null },
];

function resolveDefault(
  records: PersonalRate[],
  isPayerMe: boolean,
  paymentMethod: 'CASH' | 'CARD' | 'TRAVEL_CARD',
) {
  const currency = 'JPY' as const;
  if (!canUsePersonalExchangeRate(currency, { isPayerMe, paymentMethod }))
    return null;
  return selectDefaultExchangeRate(records, { currency, paidDate });
}

describe.each(payers)('$label 결제', ({ isPayerMe }) => {
  describe.each(methods)('$label', ({ paymentMethod }) => {
    it.each(histories)('$label', ({ records, expected }) => {
      const isPersonalApplied = isPayerMe && paymentMethod !== 'CARD';
      expect(
        resolveDefault(records, isPayerMe, paymentMethod)?.exchangeRateId ??
          null,
      ).toBe(isPersonalApplied ? expected : null);
    });
  });
});

it('같은 결제일 기록이 있으면 더 최근에 등록된 다른 날짜 기록보다 우선한다', () => {
  expect(
    selectDefaultExchangeRate(sameDateRecords, { currency: 'JPY', paidDate })
      ?.rate,
  ).toBe('9.20');
});

it('같은 결제일 기록이 없으면 같은 통화의 최신 기록을 고른다', () => {
  expect(
    selectDefaultExchangeRate(otherDateRecords, { currency: 'JPY', paidDate })
      ?.rate,
  ).toBe('9.30');
});

it('다른 통화 기록만 있으면 null을 반환한다', () => {
  expect(
    selectDefaultExchangeRate(otherDateRecords, { currency: 'EUR', paidDate }),
  ).toBeNull();
});

it('등록 시각이 같으면 ID가 큰 기록을 고른다', () => {
  const createdAt = '2026-11-05T03:00:00Z';
  expect(
    selectDefaultExchangeRate(
      [
        record({ exchangeRateId: '9', rate: '9.09', createdAt }),
        record({ exchangeRateId: '10', rate: '9.10', createdAt }),
      ],
      { currency: 'JPY', paidDate },
    )?.exchangeRateId,
  ).toBe('10');
});

it('원화이거나 통화가 없으면 내 환율을 쓰지 않는다', () => {
  expect(
    canUsePersonalExchangeRate('KRW', {
      isPayerMe: true,
      paymentMethod: 'CASH',
    }),
  ).toBe(false);
  expect(
    canUsePersonalExchangeRate(undefined, {
      isPayerMe: true,
      paymentMethod: 'CASH',
    }),
  ).toBe(false);
});

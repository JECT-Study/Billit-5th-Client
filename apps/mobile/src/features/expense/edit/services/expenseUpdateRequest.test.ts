import { makeExpenseUpdateRequest } from './expenseUpdateRequest';

const foreignInput = {
  name: ' 편의점 음료수 ',
  currency: 'USD' as const,
  paidDate: '2026-11-12',
  payment: '카드',
  payerId: '201',
  paidAmount: 2800n,
  discountAmount: 0n,
  rate: 150000n,
  splitType: 'EQUAL' as const,
  participantIds: ['201', '202'],
};

it('자동 환율이면 고른 출처를 담아 전체 입력을 만든다', () => {
  const request = makeExpenseUpdateRequest({
    ...foreignInput,
    rateOrigin: { provider: 'ECB', baseDate: '2026-11-11' },
  });
  expect(request).toEqual({
    name: '편의점 음료수',
    splitType: 'EQUAL',
    currency: 'USD',
    paidDate: '2026-11-12',
    paymentMethod: 'CARD',
    payerTripMemberId: '201',
    amount: '28.00',
    discountAmount: '0.00',
    exchangeRate: '1500.00',
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-11',
    tripMemberIds: ['201', '202'],
  });
});

it('직접 입력한 환율이면 출처 필드 키를 넣지 않는다', () => {
  const request = makeExpenseUpdateRequest({
    ...foreignInput,
    rateOrigin: null,
  });
  expect(request.exchangeRateSource).toBe('MANUAL');
  expect(request).not.toHaveProperty('exchangeRateProvider');
  expect(request).not.toHaveProperty('exchangeRateBaseDate');
});

it('원화 지출이면 출처가 있어도 출처 필드 키를 넣지 않는다', () => {
  const request = makeExpenseUpdateRequest({
    ...foreignInput,
    currency: 'KRW',
    paidAmount: 1200000n,
    rate: 100n,
    rateOrigin: { provider: 'ECB', baseDate: '2026-11-11' },
  });
  expect(request.exchangeRateSource).toBe('MANUAL');
  expect(request).not.toHaveProperty('exchangeRateProvider');
  expect(request).not.toHaveProperty('exchangeRateBaseDate');
});

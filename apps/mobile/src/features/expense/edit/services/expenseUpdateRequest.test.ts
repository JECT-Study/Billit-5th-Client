import { makeExpenseUpdateRequest } from './expenseUpdateRequest';

const foreignInput = {
  name: ' 편의점 음료수 ',
  currency: 'USD' as const,
  paidDate: '2026-11-12',
  payment: '카드',
  payerId: '201',
  isPayerCurrentMember: true,
  original: 2800n,
  discounted: 0n,
  rate: 150000n,
  isManualRateChanged: false,
  participantIds: ['201', '202'],
};

it('자동 환율이면 고른 출처를 담아 전체 입력을 만든다', () => {
  const { request } = makeExpenseUpdateRequest({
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
    originalAmount: '28.00',
    discountAmount: '0.00',
    exchangeRate: '1500.00',
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-11',
    tripMemberIds: ['201', '202'],
  });
});

it('직접 수정한 환율은 출처 필드 키를 넣지 않고 내 환율 등록 요청을 만든다', () => {
  const { request, manualRateRequest } = makeExpenseUpdateRequest({
    ...foreignInput,
    payment: '현금',
    isManualRateChanged: true,
    rateOrigin: null,
  });
  expect(request.exchangeRateSource).toBe('MANUAL');
  expect(request).not.toHaveProperty('exchangeRateProvider');
  expect(request).not.toHaveProperty('exchangeRateBaseDate');
  expect(manualRateRequest).toEqual({
    currency: 'USD',
    rate: '1500.00',
    exchangeMethod: 'CASH',
    exchangeDate: '2026-11-12',
  });
});

it('직접 입력 환율로 저장된 지출을 그대로 두면 MANUAL을 유지한다', () => {
  const { request, manualRateRequest } = makeExpenseUpdateRequest({
    ...foreignInput,
    rateOrigin: null,
  });
  expect(request.exchangeRateSource).toBe('MANUAL');
  expect(request).not.toHaveProperty('exchangeRateProvider');
  expect(manualRateRequest).toBeNull();
});

it('원화 지출이면 출처가 있어도 출처 필드 키를 넣지 않는다', () => {
  const { request } = makeExpenseUpdateRequest({
    ...foreignInput,
    currency: 'KRW',
    original: 1200000n,
    rate: 100n,
    rateOrigin: { provider: 'ECB', baseDate: '2026-11-11' },
  });
  expect(request.exchangeRateSource).toBe('MANUAL');
  expect(request).not.toHaveProperty('exchangeRateProvider');
  expect(request).not.toHaveProperty('exchangeRateBaseDate');
});

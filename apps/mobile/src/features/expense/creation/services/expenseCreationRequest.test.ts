import {
  makeExpenseCreationRequest,
  toPaymentMethod,
} from './expenseCreationRequest';

const input = {
  name: ' 식사 ',
  currency: 'EUR' as const,
  paidDate: '2026-11-27',
  payment: '현금',
  payerId: '1',
  paidAmount: 2500000n,
  discountAmount: 10000n,
  rate: 146265n,
  referenceRate: null,
  isManualRateChanged: true,
  participantIds: ['1', '2'],
};

it('입력값을 지출 요청으로 변환한다', () => {
  const request = makeExpenseCreationRequest(input);
  expect(request).toMatchObject({
    name: '식사',
    paymentMethod: 'CASH',
    amount: '25000.00',
    discountAmount: '100.00',
    exchangeRate: '1462.65',
    exchangeRateSource: 'MANUAL',
    tripMemberIds: ['1', '2'],
  });
  expect(request).not.toHaveProperty('originalAmount');
  expect(request).not.toHaveProperty('exchangeRateProvider');
  expect(request).not.toHaveProperty('exchangeRateBaseDate');
});

it('화면의 지출수단 문구를 결제 수단 코드로 바꾼다', () => {
  expect(toPaymentMethod('현금')).toBe('CASH');
  expect(toPaymentMethod('카드')).toBe('CARD');
  expect(toPaymentMethod('트래블카드')).toBe('TRAVEL_CARD');
});

it('자동 환율은 조회한 제공 기관과 기준일을 지출 요청에 그대로 담는다', () => {
  const request = makeExpenseCreationRequest({
    ...input,
    referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
    isManualRateChanged: false,
  });
  expect(request).toMatchObject({
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-26',
  });
});

it('직접 수정하거나 내 환율을 쓴 환율과 원화 지출은 환율 출처 정보를 생략한다', () => {
  for (const overrides of [
    { isManualRateChanged: true },
    { currency: 'KRW' as const, isManualRateChanged: false },
  ]) {
    const request = makeExpenseCreationRequest({
      ...input,
      ...overrides,
      referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
    });
    expect(request.exchangeRateSource).toBe('MANUAL');
    expect(request).not.toHaveProperty('exchangeRateProvider');
    expect(request).not.toHaveProperty('exchangeRateBaseDate');
  }
});

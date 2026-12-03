import { makeExpenseCreationRequest } from './expenseCreationRequest';

const input = {
  name: ' 식사 ',
  currency: 'EUR' as const,
  paidDate: '2026-11-27',
  payment: '현금',
  payerId: '1',
  isPayerCurrentMember: true,
  paidAmount: 2500000n,
  discountAmount: 10000n,
  rate: 146265n,
  referenceRate: null,
  isManualRateChanged: true,
  participantIds: ['1', '2'],
};

it('입력값을 지출 요청과 직접 입력 환율 요청으로 변환한다', () => {
  const result = makeExpenseCreationRequest(input);
  expect(result.request).toMatchObject({
    name: '식사',
    paymentMethod: 'CASH',
    amount: '25000.00',
    discountAmount: '100.00',
    exchangeRate: '1462.65',
    exchangeRateSource: 'MANUAL',
    tripMemberIds: ['1', '2'],
  });
  expect(result.request).not.toHaveProperty('originalAmount');
  expect(result.request).not.toHaveProperty('exchangeRateProvider');
  expect(result.request).not.toHaveProperty('exchangeRateBaseDate');
  expect(result.manualRateRequest).toEqual({
    currency: 'EUR',
    rate: '1462.65',
    exchangeMethod: 'CASH',
    exchangeDate: '2026-11-27',
  });
});

it('다른 사람이 결제한 지출은 환율을 지출에 적용하지만 내 환율로 등록하지 않는다', () => {
  const result = makeExpenseCreationRequest({
    ...input,
    payerId: '2',
    isPayerCurrentMember: false,
  });
  expect(result.request.payerTripMemberId).toBe('2');
  expect(result.request.exchangeRate).toBe('1462.65');
  expect(result.manualRateRequest).toBeNull();
});

it('카드 결제나 자동 환율은 별도의 내 환율 등록 요청을 만들지 않는다', () => {
  expect(
    makeExpenseCreationRequest({ ...input, payment: '카드' }).manualRateRequest,
  ).toBeNull();
  expect(
    makeExpenseCreationRequest({
      ...input,
      referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
      isManualRateChanged: false,
    }).manualRateRequest,
  ).toBeNull();
});

it('자동 환율은 조회한 제공 기관과 기준일을 지출 요청에 그대로 담는다', () => {
  const result = makeExpenseCreationRequest({
    ...input,
    referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
    isManualRateChanged: false,
  });
  expect(result.request).toMatchObject({
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-26',
  });
});

it('직접 수정한 환율과 원화 지출은 환율 출처 정보를 생략한다', () => {
  for (const overrides of [
    { isManualRateChanged: true },
    { currency: 'KRW' as const, isManualRateChanged: false },
  ]) {
    const { request } = makeExpenseCreationRequest({
      ...input,
      ...overrides,
      referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
    });
    expect(request.exchangeRateSource).toBe('MANUAL');
    expect(request).not.toHaveProperty('exchangeRateProvider');
    expect(request).not.toHaveProperty('exchangeRateBaseDate');
  }
});

import { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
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
  splitType: 'EQUAL' as const,
  participantIds: ['1', '2'],
};

it('직접 입력한 환율을 지출 요청에 담고, 1/N 지출의 할인은 0으로 보낸다', () => {
  const result = makeExpenseCreationRequest(input);
  expect(result).toMatchObject({
    name: '식사',
    paymentMethod: 'CASH',
    amount: '25000.00',
    discountAmount: '0.00',
    exchangeRate: '1462.65',
    exchangeRateSource: 'MANUAL',
    tripMemberIds: ['1', '2'],
  });
  expect(result).not.toHaveProperty('items');
  expect(result).not.toHaveProperty('originalAmount');
  expect(result).not.toHaveProperty('exchangeRateProvider');
  expect(result).not.toHaveProperty('exchangeRateBaseDate');
});

it('다른 사람이 결제한 지출에도 직접 입력한 환율을 적용한다', () => {
  const result = makeExpenseCreationRequest({
    ...input,
    payerId: '2',
  });
  expect(result.payerTripMemberId).toBe('2');
  expect(result.exchangeRate).toBe('1462.65');
});

it('화면의 지출수단 문구를 결제 수단 코드로 바꾼다', () => {
  expect(toPaymentMethod('현금')).toBe('CASH');
  expect(toPaymentMethod('카드')).toBe('CARD');
  expect(toPaymentMethod('트래블카드')).toBe('TRAVEL_CARD');
});

it('자동 환율은 조회한 제공 기관과 기준일을 지출 요청에 그대로 담는다', () => {
  const result = makeExpenseCreationRequest({
    ...input,
    referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
  });
  expect(result).toMatchObject({
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-26',
  });
});

it('직접 수정한 환율과 원화 지출은 환율 출처 정보를 생략한다', () => {
  for (const overrides of [
    { referenceRate: null },
    {
      currency: 'KRW' as const,
      referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
    },
  ]) {
    const request = makeExpenseCreationRequest({ ...input, ...overrides });
    expect(request.exchangeRateSource).toBe('MANUAL');
    expect(request).not.toHaveProperty('exchangeRateProvider');
    expect(request).not.toHaveProperty('exchangeRateBaseDate');
  }
});

it('품목별 요청은 최상위 참여자 없이 분배할 품목과 자동 환율 정보를 담는다', () => {
  const itemResult = validateExpenseItems(
    [
      {
        id: 'a',
        name: '식사',
        amount: '20000',
        discount: '0',
        participantIds: ['2', '1'],
      },
      {
        id: 'b',
        name: '커피',
        amount: '1000',
        discount: '100',
        participantIds: ['1', '3'],
      },
      {
        id: 'c',
        name: '기타',
        amount: '4100',
        discount: '',
        participantIds: ['2', '1', '3'],
        isRemainderItem: true,
      },
    ],
    input.currency,
    input.paidAmount,
    input.discountAmount,
  );
  const result = makeExpenseCreationRequest({
    ...input,
    splitType: 'BY_ITEM',
    itemResult,
    referenceRate: { provider: 'ECB', baseDate: '2026-11-26' },
  });
  expect(result).not.toHaveProperty('tripMemberIds');
  expect(result).toMatchObject({
    splitType: 'BY_ITEM',
    amount: '25000.00',
    discountAmount: '100.00',
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-26',
    items: [
      {
        name: '식사',
        amount: '20000.00',
        discountAmount: '0.00',
        tripMemberIds: ['2', '1'],
      },
      {
        name: '커피',
        amount: '1000.00',
        discountAmount: '100.00',
        tripMemberIds: ['1', '3'],
      },
      {
        name: '기타',
        amount: '4200.00',
        discountAmount: '0.00',
        tripMemberIds: ['2', '1', '3'],
      },
    ],
  });
});

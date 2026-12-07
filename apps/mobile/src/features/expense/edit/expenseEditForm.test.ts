import {
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHOD_OPTIONS,
  toExpenseEditFormValues,
} from './expenseEditForm';
import {
  MOCK_AUTO_EXPENSE,
  MOCK_KRW_EXPENSE,
  MOCK_MANUAL_EXPENSE,
} from '@/mocks/expenseApiMock';

it('결제 수단 라벨은 등록 화면의 버튼 순서와 같다', () => {
  expect(PAYMENT_METHOD_OPTIONS).toEqual(['현금', '카드', '트래블카드']);
  expect(PAYMENT_METHOD_LABELS.TRAVEL_CARD).toBe('트래블카드');
});

it('자동 환율 외화 지출을 폼 초기값으로 바꾸며 환율 출처도 담는다', () => {
  expect(toExpenseEditFormValues(MOCK_AUTO_EXPENSE)).toEqual({
    name: '편의점 음료수',
    amount: '28',
    discount: '',
    currency: 'USD',
    paidDate: MOCK_AUTO_EXPENSE.paidDate,
    payment: '카드',
    payerId: MOCK_AUTO_EXPENSE.payerTripMemberId,
    participantIds: MOCK_AUTO_EXPENSE.shares.map((s) => s.tripMemberId),
    exchangeRate: '1500.00',
    exchangeRateSource: 'AUTO',
    exchangeRateOrigin: {
      provider: 'ECB',
      baseDate: MOCK_AUTO_EXPENSE.exchangeRateBaseDate,
    },
  });
});

it('직접 입력 환율 지출은 출처가 없고 할인 후 금액을 채운다', () => {
  const values = toExpenseEditFormValues(MOCK_MANUAL_EXPENSE);
  expect(values.amount).toBe('28');
  expect(values.payment).toBe('현금');
  expect(values.exchangeRateSource).toBe('MANUAL');
  expect(values.exchangeRateOrigin).toBeNull();
});

it('소수 금액은 소수점 아래를 유지한다', () => {
  const values = toExpenseEditFormValues({
    ...MOCK_MANUAL_EXPENSE,
    amount: '30.50',
  });
  expect(values.amount).toBe('30.50');
});

it('예전에 할인을 넣고 저장한 1/N 지출도 할인은 비워서 불러온다', () => {
  expect(MOCK_MANUAL_EXPENSE.discountAmount).toBe('2.00');
  expect(toExpenseEditFormValues(MOCK_MANUAL_EXPENSE).discount).toBe('');
});

it('원화 지출은 정수 금액과 1.00 환율을 쓴다', () => {
  const values = toExpenseEditFormValues(MOCK_KRW_EXPENSE);
  expect(values.amount).toBe('12000');
  expect(values.exchangeRate).toBe('1.00');
  expect(values.payment).toBe('트래블카드');
  expect(values.exchangeRateOrigin).toBeNull();
});

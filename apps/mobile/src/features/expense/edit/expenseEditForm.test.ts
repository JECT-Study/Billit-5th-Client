import { toExpenseEditFormValues, toExpenseItemInput } from './expenseEditForm';
import { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import {
  MOCK_AUTO_EXPENSE,
  MOCK_KRW_EXPENSE,
  MOCK_MANUAL_EXPENSE,
} from '@/mocks/expenseApiMock';

it('자동 환율 외화 지출을 폼 초기값으로 바꾸며 환율 출처도 담는다', () => {
  expect(toExpenseEditFormValues(MOCK_AUTO_EXPENSE)).toEqual({
    splitType: 'EQUAL',
    name: '편의점 음료수',
    amount: '28',
    discount: '',
    currency: 'USD',
    paidDate: MOCK_AUTO_EXPENSE.paidDate,
    payment: '카드',
    payerId: MOCK_AUTO_EXPENSE.payerTripMemberId,
    participantIds: MOCK_AUTO_EXPENSE.shares.map((s) => s.tripMemberId),
    items: [],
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

describe('품목별 지출', () => {
  const item = {
    expenseItemId: '701',
    name: '맥주',
    amount: '20.00',
    discountAmount: '2.00',
    sortOrder: 0,
    tripMemberIds: ['201', '202'],
  };
  const byItem = {
    ...MOCK_AUTO_EXPENSE,
    splitType: 'BY_ITEM' as const,
    amount: '25.00',
    discountAmount: '3.00',
    items: [
      item,
      {
        ...item,
        expenseItemId: '702',
        name: '기타',
        amount: '10.50',
        discountAmount: '0.00',
        sortOrder: 1,
        tripMemberIds: ['201'],
      },
    ],
  };

  it('저장된 품목을 순서대로 품목 입력으로 바꾼다', () => {
    const values = toExpenseEditFormValues(byItem);
    expect(values.splitType).toBe('BY_ITEM');
    expect(values.items).toEqual([
      {
        id: '701',
        name: '맥주',
        amount: '20',
        discount: '2',
        participantIds: ['201', '202'],
      },
      {
        id: '702',
        name: '기타',
        amount: '10.50',
        discount: '',
        participantIds: ['201'],
      },
    ]);
  });

  it('불러온 품목은 전체 할인이 품목 금액에 남아 있어 수정 없이도 합계가 맞는다', () => {
    const values = toExpenseEditFormValues({
      ...byItem,
      items: [item, { ...byItem.items[1], amount: '10.00' }],
    });
    expect(
      validateExpenseItems(values.items, 'USD', 2500n, 300n),
    ).toMatchObject({ valid: true, amountStatus: 'matched' });
  });

  it('부담액 목록에 없는 품목 부담자도 참여자 후보에 겹치지 않게 넣는다', () => {
    const values = toExpenseEditFormValues({
      ...byItem,
      shares: [{ tripMemberId: '201', amount: '25.00', amountKrw: '37500.00' }],
    });
    expect(values.participantIds).toEqual(['201', '202']);
  });

  it('이름 없는 품목은 빈칸으로 두어 이름을 다시 입력하게 한다', () => {
    expect(toExpenseItemInput({ ...item, name: null }).name).toBe('');
  });
});

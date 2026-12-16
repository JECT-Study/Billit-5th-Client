import { getExpenseFormErrors } from './expenseFormErrors';
import {
  validateExpenseItems,
  type ExpenseItemInput,
} from './expenseItemValidation';

const validation = {
  paidAmount: 2500n,
  discountAmount: 0n,
  rate: 150000n,
  isOriginalAmountExceeded: false,
  isKrwAmountExceeded: false,
};
const base = {
  currency: 'USD' as const,
  amount: '25',
  discount: '',
  exchangeRate: '1500',
  validation,
  splitType: 'EQUAL' as const,
  items: [],
  itemResult: null,
};

function item(amount: string): ExpenseItemInput {
  return {
    id: amount,
    name: '식사',
    amount,
    discount: '',
    participantIds: ['1'],
  };
}

function byItem(items: ExpenseItemInput[]) {
  return {
    ...base,
    splitType: 'BY_ITEM' as const,
    items,
    itemResult: validateExpenseItems(items, 'USD', 2500n, 0n),
  };
}

it('올바른 입력이면 오류가 없다', () => {
  expect(getExpenseFormErrors(base)).toEqual({
    amountError: undefined,
    discountError: undefined,
    rateError: undefined,
    amountMismatchError: undefined,
    difference: '',
  });
});

it('통화에 맞는 금액 형식 안내를 보여준다', () => {
  const invalid = { ...validation, paidAmount: null, discountAmount: null };
  expect(
    getExpenseFormErrors({ ...base, discount: 'x', validation: invalid }),
  ).toMatchObject({
    amountError: expect.stringContaining('소수점 최대 2자리'),
    discountError: expect.stringContaining('소수점 최대 2자리'),
  });
  expect(
    getExpenseFormErrors({ ...base, currency: 'KRW', validation: invalid })
      .amountError,
  ).toBe('0 이상의 숫자로 입력해주세요. (정수 최대 10자리)');
});

it('환율이 0이거나 원화 환산액이 너무 크면 환율 오류를 보여준다', () => {
  expect(
    getExpenseFormErrors({ ...base, validation: { ...validation, rate: 0n } })
      .rateError,
  ).toMatch(/0보다 큰 숫자/);
  expect(
    getExpenseFormErrors({
      ...base,
      validation: { ...validation, isKrwAmountExceeded: true },
    }).rateError,
  ).toMatch(/원화 환산 금액/);
});

describe('품목별 금액 차이', () => {
  it('품목 합계가 부족하면 남은 금액을 안내한다', () => {
    expect(getExpenseFormErrors(byItem([item('20')]))).toMatchObject({
      amountMismatchError: '품목별 금액의 총합이 총 금액보다 $5 적어요.',
      difference: '$5',
    });
  });

  it('빈 품목을 추가해도 입력된 품목의 차액을 보여주고 저장은 막는다', () => {
    const input = byItem([
      item('20'),
      { ...item(''), id: 'new', name: '', participantIds: [] },
    ]);
    expect(input.itemResult.valid).toBe(false);
    expect(getExpenseFormErrors(input)).toMatchObject({
      amountMismatchError: '품목별 금액의 총합이 총 금액보다 $5 적어요.',
      difference: '$5',
    });
  });

  it('입력한 품목 금액이 유효하지 않으면 차액을 보여주지 않는다', () => {
    const input = byItem([item('20'), item('1.234'), item('')]);
    expect(getExpenseFormErrors(input).amountMismatchError).toBeUndefined();
  });

  it('품목 합계가 넘치면 넘친 금액을 안내한다', () => {
    expect(
      getExpenseFormErrors(byItem([item('20'), item('7.50')]))
        .amountMismatchError,
    ).toBe('품목별 금액의 총합이 총 금액보다 $2.50 넘어요.');
  });

  it('합계가 맞거나 품목 금액을 아직 입력하지 않았으면 안내하지 않는다', () => {
    expect(
      getExpenseFormErrors(byItem([item('25')])).amountMismatchError,
    ).toBeUndefined();
    expect(
      getExpenseFormErrors(byItem([item('')])).amountMismatchError,
    ).toBeUndefined();
  });

  it('전체 1/N이면 품목 결과가 있어도 안내하지 않는다', () => {
    expect(
      getExpenseFormErrors({ ...byItem([item('20')]), splitType: 'EQUAL' })
        .amountMismatchError,
    ).toBeUndefined();
  });
});

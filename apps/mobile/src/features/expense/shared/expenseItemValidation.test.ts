import {
  validateExpenseItems,
  type ExpenseItemInput,
} from './expenseItemValidation';

const items: ExpenseItemInput[] = [
  {
    id: '1',
    name: '스테이크',
    amount: '70',
    discount: '10',
    participantIds: ['1', '2', '3'],
  },
  {
    id: '2',
    name: '콜라',
    amount: '30',
    discount: '',
    participantIds: ['1', '2'],
  },
];

it('품목명은 공백이 아닌 한 글자부터 입력할 수 있다', () => {
  const item = { ...items[0], name: '밥', amount: '10', discount: '' };
  expect(validateExpenseItems([item], 'KRW', 1000n, 0n, false).valid).toBe(
    true,
  );
  expect(
    validateExpenseItems([{ ...item, name: ' ' }], 'KRW', 1000n, 0n, false)
      .valid,
  ).toBe(false);
});

it('실제 결제액과 할인을 반영해 남은 금액을 선택된 참여자의 품목으로 추가한다', () => {
  const result = validateExpenseItems(items, 'USD', 10000n, 500n, true);
  expect(result.remainder).toBe(1500n);
  expect(result.displayRemainder).toBe(1000n);
  expect(result.valid).toBe(true);
});

it('화면의 남은 금액과 전체 할인 전 요청 금액을 구분한다', () => {
  const item = { ...items[0], amount: '80000', discount: '' };
  const result = validateExpenseItems([item], 'KRW', 10000000n, 1000000n, true);
  expect(result.displayRemainder).toBe(2000000n);
  expect(result.remainder).toBe(3000000n);
  expect(result.amountStatus).toBe('distributable');
  expect(result.valid).toBe(true);
  expect(
    validateExpenseItems([item], 'KRW', 10000000n, 1000000n, false).valid,
  ).toBe(false);
});

it('화면 차액이 0이면 숨겨진 분배 선택으로 품목을 추가하지 않는다', () => {
  const item = { ...items[0], amount: '100000', discount: '' };
  const result = validateExpenseItems([item], 'KRW', 10000000n, 1000000n, true);
  expect(result.displayRemainder).toBe(0n);
  expect(result.remainder).toBe(1000000n);
  expect(result.valid).toBe(false);
});

it('화면 차액이 음수여도 전체 할인을 반영한 합계가 맞으면 진행한다', () => {
  const item = { ...items[0], amount: '100000', discount: '' };
  const result = validateExpenseItems([item], 'KRW', 9000000n, 1000000n, false);
  expect(result.displayRemainder).toBe(-1000000n);
  expect(result.remainder).toBe(0n);
  expect(result.amountStatus).toBe('matched');
  expect(result.valid).toBe(true);
});

it('품목 할인과 전체 할인이 모두 있는 정상 합계도 진행한다', () => {
  const item = { ...items[0], amount: '110000', discount: '10000' };
  const result = validateExpenseItems([item], 'KRW', 9000000n, 1000000n, false);
  expect(result.amountStatus).toBe('matched');
  expect(result.valid).toBe(true);
});

it('전체 할인을 반영해도 품목 금액이 넘으면 초과 금액을 알려준다', () => {
  const item = { ...items[0], amount: '120000', discount: '' };
  const result = validateExpenseItems([item], 'KRW', 10000000n, 1000000n, true);
  expect(result.remainder).toBe(-1000000n);
  expect(result.amountStatus).toBe('excess');
  expect(result.valid).toBe(false);
});

it('화면상 남은 금액이 없지만 서버 금액이 부족하면 임의의 품목 없이 막는다', () => {
  const item = { ...items[0], amount: '105000', discount: '' };
  const result = validateExpenseItems([item], 'KRW', 10000000n, 1000000n, true);
  expect(result.displayRemainder).toBe(-500000n);
  expect(result.remainder).toBe(500000n);
  expect(result.amountStatus).toBe('inconsistent');
  expect(result.valid).toBe(false);
});

it('남은 금액 미분배, 초과 입력, 잘못된 할인 또는 누락된 참여자를 차단한다', () => {
  expect(validateExpenseItems(items, 'USD', 10000n, 500n, false).valid).toBe(
    false,
  );
  expect(validateExpenseItems(items, 'USD', 100n, 0n, true).valid).toBe(false);
  expect(
    validateExpenseItems([{ ...items[0], discount: '71' }], 'USD', 0n, 0n, true)
      .valid,
  ).toBe(false);
  expect(
    validateExpenseItems(
      [{ ...items[0], participantIds: [] }],
      'USD',
      6000n,
      0n,
      false,
    ).valid,
  ).toBe(false);
});

it.each([
  ['', ''],
  ['1.2', ''],
  ['100', '101'],
  ['100', '1.2'],
])(
  '잘못된 원화 금액이나 할인은 차액을 표시하지 않는다 (%s, %s)',
  (amount, discount) => {
    const result = validateExpenseItems(
      [{ ...items[0], amount, discount }],
      'KRW',
      10000n,
      0n,
      true,
    );
    expect(result).toMatchObject({
      valid: false,
      amountStatus: null,
      displayRemainder: null,
      remainder: null,
    });
  },
);

it('한 품목 안에 같은 참여자가 두 번 있으면 차단한다', () => {
  const duplicate = { ...items[0], participantIds: ['1', '1'] };
  expect(validateExpenseItems([duplicate], 'USD', 6000n, 0n, false).valid).toBe(
    false,
  );
});

it('품목 할인까지 포함한 할인 전 총액이 10자리를 넘는지 확인한다', () => {
  const item = { ...items[0], amount: '9999999999', discount: '1' };
  expect(
    validateExpenseItems([item], 'KRW', 999999999800n, 0n, false),
  ).toMatchObject({ valid: true, isOriginalAmountExceeded: false });
  expect(
    validateExpenseItems([item], 'KRW', 999999999900n, 0n, true),
  ).toMatchObject({
    valid: false,
    isOriginalAmountExceeded: true,
    amountStatus: null,
  });
});

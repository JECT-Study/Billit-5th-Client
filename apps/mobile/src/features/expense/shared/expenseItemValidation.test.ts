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

const remainderItem: ExpenseItemInput = {
  id: '3',
  name: '기타',
  amount: '10',
  discount: '',
  participantIds: ['1', '2', '3'],
  isRemainderItem: true,
};

it('품목명은 공백이 아닌 한 글자부터 입력할 수 있다', () => {
  const item = { ...items[0], name: '밥', amount: '10', discount: '' };
  expect(validateExpenseItems([item], 'KRW', 1000n, 0n).valid).toBe(true);
  expect(
    validateExpenseItems([{ ...item, name: ' ' }], 'KRW', 1000n, 0n).valid,
  ).toBe(false);
});

it.each(['お寿司', '抹茶ラテ', '麻婆豆腐', 'Crème brûlée', 'コーヒー(大)'])(
  '다양한 언어와 기호를 포함한 품목명을 허용한다: %s',
  (name) => {
    const item = { ...items[0], name, amount: '10', discount: '' };
    expect(validateExpenseItems([item], 'KRW', 1000n, 0n).valid).toBe(true);
  },
);

it('품목명은 공백 포함 50자까지 허용하고 51자부터 진행을 막는다', () => {
  const item = {
    ...items[0],
    name: 'あ'.repeat(50),
    amount: '10',
    discount: '',
  };
  expect(validateExpenseItems([item], 'KRW', 1000n, 0n).valid).toBe(true);
  expect(
    validateExpenseItems(
      [{ ...item, name: item.name + 'あ' }],
      'KRW',
      1000n,
      0n,
    ).valid,
  ).toBe(false);
});

it('남은 금액을 품목으로 추가하면 화면 차액이 0이 되고 서버 요청 금액도 맞는다', () => {
  const before = validateExpenseItems(items, 'USD', 10000n, 500n);
  expect(before).toMatchObject({
    displayRemainder: 1000n,
    remainder: 1500n,
    amountStatus: 'distributable',
    valid: false,
  });

  const after = validateExpenseItems(
    [...items, remainderItem],
    'USD',
    10000n,
    500n,
  );
  expect(after).toMatchObject({
    displayRemainder: 0n,
    remainder: 500n,
    amountRemainder: 0n,
    amountStatus: 'matched',
    valid: true,
  });
});

it('추가한 품목 금액을 줄이면 남은 차액을 다시 품목으로 추가할 수 있다', () => {
  const edited = validateExpenseItems(
    [...items, { ...remainderItem, amount: '6', name: '팁' }],
    'USD',
    10000n,
    500n,
  );
  expect(edited).toMatchObject({
    displayRemainder: 400n,
    amountStatus: 'distributable',
    valid: false,
  });

  const completed = validateExpenseItems(
    [
      ...items,
      { ...remainderItem, amount: '6', name: '팁' },
      { ...remainderItem, id: '4', amount: '4' },
    ],
    'USD',
    10000n,
    500n,
  );
  expect(completed).toMatchObject({
    displayRemainder: 0n,
    amountStatus: 'matched',
    valid: true,
  });
});

it('화면 차액이 없는데 전체 할인 때문에 서버 금액이 부족하면 자동 품목 없이 막는다', () => {
  const item = { ...items[0], amount: '100000', discount: '' };
  const result = validateExpenseItems([item], 'KRW', 10000000n, 1000000n);
  expect(result).toMatchObject({
    displayRemainder: 0n,
    remainder: 1000000n,
    amountStatus: 'inconsistent',
    valid: false,
  });
});

it('화면 차액이 음수여도 전체 할인을 반영한 합계가 맞으면 진행한다', () => {
  const item = { ...items[0], amount: '100000', discount: '' };
  expect(validateExpenseItems([item], 'KRW', 9000000n, 1000000n)).toMatchObject(
    {
      displayRemainder: -1000000n,
      remainder: 0n,
      amountStatus: 'matched',
      valid: true,
    },
  );
});

it('품목 할인과 전체 할인이 모두 있는 정상 합계도 진행한다', () => {
  const item = { ...items[0], amount: '110000', discount: '10000' };
  expect(validateExpenseItems([item], 'KRW', 9000000n, 1000000n)).toMatchObject(
    {
      amountStatus: 'matched',
      valid: true,
    },
  );
});

it('전체 할인 반영 후 품목 금액이 넘으면 진행을 막는다', () => {
  const item = { ...items[0], amount: '120000', discount: '' };
  expect(
    validateExpenseItems([item], 'KRW', 10000000n, 1000000n),
  ).toMatchObject({
    amountRemainder: -1000000n,
    amountStatus: 'excess',
    valid: false,
  });
});

it('잘못된 금액, 품목 할인, 정산 대상자는 진행을 막는다', () => {
  expect(validateExpenseItems(items, 'USD', 100n, 0n).valid).toBe(false);
  expect(
    validateExpenseItems([{ ...items[0], discount: '71' }], 'USD', 0n, 0n)
      .valid,
  ).toBe(false);
  expect(
    validateExpenseItems(
      [{ ...items[0], participantIds: [] }],
      'USD',
      6000n,
      0n,
    ).valid,
  ).toBe(false);
  expect(
    validateExpenseItems(
      [{ ...items[0], participantIds: ['1', '1'] }],
      'USD',
      6000n,
      0n,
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
    expect(
      validateExpenseItems(
        [{ ...items[0], amount, discount }],
        'KRW',
        10000n,
        0n,
      ),
    ).toMatchObject({
      valid: false,
      amountStatus: null,
      displayRemainder: null,
      remainder: null,
    });
  },
);

it('품목 할인까지 포함한 할인 전 총액의 자릿수를 확인한다', () => {
  const item = { ...items[0], amount: '9999999999', discount: '1' };
  expect(validateExpenseItems([item], 'KRW', 999999999800n, 0n)).toMatchObject({
    valid: true,
    isOriginalAmountExceeded: false,
  });
  expect(validateExpenseItems([item], 'KRW', 999999999900n, 0n)).toMatchObject({
    valid: false,
    isOriginalAmountExceeded: true,
    amountStatus: null,
  });
});

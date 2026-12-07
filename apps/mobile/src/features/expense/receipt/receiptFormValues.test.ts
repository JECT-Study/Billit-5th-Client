import {
  hasReceiptFormValues,
  getReceiptSplitType,
  toReceiptFormValues,
  toReceiptItems,
} from '@/features/expense/receipt/receiptFormValues';
import {
  receiptRecognitionSchema,
  type ReceiptRecognition,
} from '@/features/expense/receipt/receiptRecognitionSchema';

const empty: ReceiptRecognition = {
  name: null,
  paidDate: null,
  currency: null,
  amount: null,
  discountAmount: null,
  items: [],
};

it('빈 품목은 인식 성공 여부와 자동 탭 선택에 포함하지 않는다', () => {
  const blank = { name: '  ', amount: null, discountAmount: null };
  const single = { name: '콜라', amount: null, discountAmount: null };
  const parse = (items: ReceiptRecognition['items']) =>
    receiptRecognitionSchema.parse({ ...empty, items });
  expect(parse([blank]).items).toEqual([]);
  const result = parse([blank, single]);
  expect(result.items).toEqual([single]);
  expect(getReceiptSplitType(result.items.length, 'auto')).toBe('EQUAL');
  expect(parse([{ ...blank, amount: '0.00' }]).items).toHaveLength(1);
});

it('영수증 기록 진입 시 단품은 총지출, 여러 품목은 품목별 기록을 선택한다', () => {
  expect(getReceiptSplitType(0, 'auto')).toBe('EQUAL');
  expect(getReceiptSplitType(1, 'auto')).toBe('EQUAL');
  expect(getReceiptSplitType(2, 'auto')).toBe('BY_ITEM');
});

it('입력 화면에서 스캔하면 선택한 탭을 유지한다', () => {
  expect(getReceiptSplitType(0, 'BY_ITEM')).toBe('BY_ITEM');
  expect(getReceiptSplitType(1, 'BY_ITEM')).toBe('BY_ITEM');
  expect(getReceiptSplitType(2, 'EQUAL')).toBe('EQUAL');
});

it('단품을 총지출로 기록하면 전체 할인과 품목 할인을 합산한다', () => {
  expect(
    toReceiptFormValues(
      {
        ...empty,
        amount: '90.00',
        discountAmount: '5.00',
        items: [{ name: '식사', amount: '100.00', discountAmount: '5.00' }],
      },
      '2026-12-02',
      'EQUAL',
    ),
  ).toMatchObject({ amount: '90', discount: '10' });
});

it('인식한 값을 폼 입력값으로 바꾸고 정수 금액의 소수부를 뺀다', () => {
  expect(
    toReceiptFormValues(
      {
        ...empty,
        name: ' Sushi Bar ',
        paidDate: '2026-11-05',
        currency: 'JPY',
        amount: '1100.00',
        discountAmount: '100.00',
      },
      '2026-12-02',
    ),
  ).toEqual({
    name: 'Sushi Bar',
    paidDate: '2026-11-05',
    currency: 'JPY',
    amount: '1100',
    discount: '100',
  });
});

it('소수 금액은 그대로 두고 할인이 없으면 할인 입력란을 비운다', () => {
  expect(
    toReceiptFormValues(
      { ...empty, currency: 'USD', amount: '12.50', discountAmount: null },
      '2026-12-02',
    ),
  ).toEqual({ currency: 'USD', amount: '12.50', discount: '' });
  expect(
    toReceiptFormValues(
      { ...empty, amount: '10.00', discountAmount: '0.00' },
      '2026-12-02',
    ),
  ).toEqual({ amount: '10', discount: '' });
});

it('읽지 못했거나 쓸 수 없는 값은 넣지 않는다', () => {
  const values = toReceiptFormValues(
    {
      ...empty,
      name: '   ',
      paidDate: '2026-12-03',
      currency: 'GBP',
      discountAmount: null,
    },
    '2026-12-02',
  );
  expect(values).toEqual({});
  expect(hasReceiptFormValues(values)).toBe(false);
  expect(
    toReceiptFormValues({ ...empty, paidDate: '2026-02-30' }, '2026-12-02'),
  ).toEqual({});
});

it('결제 금액을 읽지 못해도 읽은 전체 할인은 반영한다', () => {
  expect(
    toReceiptFormValues(
      { ...empty, amount: null, discountAmount: '5.00' },
      '2026-12-02',
    ),
  ).toEqual({ discount: '5' });
});

it('지출명은 최대 길이까지만 넣는다', () => {
  expect(
    toReceiptFormValues({ ...empty, name: '가'.repeat(30) }, '2026-12-02').name,
  ).toHaveLength(20);
});

it('영수증 인식 품목을 입력값으로 바꾸고 읽지 못한 값은 비우며 긴 이름은 유지한다', () => {
  let id = 0;
  expect(
    toReceiptItems(
      [
        {
          name: '긴품목이름입니다열두글자를넘어요',
          amount: '1000.00',
          discountAmount: '100.00',
        },
        { name: null, amount: '200.00', discountAmount: null },
      ],
      () => String(++id),
    ),
  ).toEqual([
    {
      id: '1',
      name: '긴품목이름입니다열두글자를넘어요',
      amount: '1000',
      discount: '100',
      participantIds: [],
    },
    { id: '2', name: '', amount: '200', discount: '', participantIds: [] },
  ]);
});

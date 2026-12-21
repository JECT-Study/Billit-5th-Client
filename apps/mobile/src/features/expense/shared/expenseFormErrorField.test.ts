import {
  getFirstExpenseErrorField,
  getItemScrollKey,
  isParticipantErrorField,
} from './expenseFormErrorField';
import type { ExpenseItemInput } from './expenseItemValidation';

const validResult = {
  validation: {
    paidAmount: 2500n,
    discountAmount: 0n,
    rate: 150000n,
    isOriginalAmountExceeded: false,
    isKrwAmountExceeded: false,
    isValid: false,
  },
  errors: {
    amountError: undefined,
    discountError: undefined,
    rateError: undefined,
    amountMismatchError: undefined,
    difference: '',
  },
} as Parameters<typeof getFirstExpenseErrorField>[0]['result'];

const base = {
  splitType: 'EQUAL' as const,
  name: '저녁',
  currency: 'USD' as const,
  items: [] as ExpenseItemInput[],
  selectedParticipants: ['a'],
  hasPayer: true,
  isRateFetching: false,
  result: validResult,
};

function item(values: Partial<ExpenseItemInput>): ExpenseItemInput {
  return {
    id: 'item',
    name: '식사',
    amount: '10',
    discount: '',
    participantIds: ['a'],
    ...values,
  };
}

describe('getFirstExpenseErrorField', () => {
  it('지출명이 비었으면 지출명을 가리킨다', () => {
    expect(getFirstExpenseErrorField({ ...base, name: ' ' })).toEqual({
      kind: 'field',
      field: 'name',
    });
  });

  it('통화가 없거나 금액이 잘못되면 총 금액을 가리킨다', () => {
    expect(getFirstExpenseErrorField({ ...base, currency: undefined })).toEqual(
      { kind: 'field', field: 'amount' },
    );
    expect(
      getFirstExpenseErrorField({
        ...base,
        result: {
          ...validResult,
          validation: { ...validResult.validation, paidAmount: null },
        },
      }),
    ).toEqual({ kind: 'field', field: 'amount' });
  });

  it('품목별 기록이면 처음 잘못된 품목 입력란을 가리킨다', () => {
    expect(
      getFirstExpenseErrorField({
        ...base,
        splitType: 'BY_ITEM',
        items: [item({ id: 'ok' }), item({ id: 'bad', participantIds: [] })],
      }),
    ).toEqual({ kind: 'item', key: 'bad:participants' });
  });

  it('1/N 기록에서 정산 대상자가 없으면 정산 대상자를 가리킨다', () => {
    expect(
      getFirstExpenseErrorField({ ...base, selectedParticipants: [] }),
    ).toEqual({ kind: 'field', field: 'participants' });
  });

  it('결제자가 없으면 결제자를 가리킨다', () => {
    expect(getFirstExpenseErrorField({ ...base, hasPayer: false })).toEqual({
      kind: 'field',
      field: 'payer',
    });
  });

  it('환율을 불러오는 중이 아니고 환율이 없으면 환율을 가리킨다', () => {
    const result = {
      ...validResult,
      validation: { ...validResult.validation, rate: null },
    };
    expect(getFirstExpenseErrorField({ ...base, result })).toEqual({
      kind: 'field',
      field: 'rate',
    });
    expect(
      getFirstExpenseErrorField({ ...base, result, isRateFetching: true }),
    ).toBeNull();
  });
});

describe('isParticipantErrorField', () => {
  it('정산 대상자나 품목별 참여자 오류만 참여자 오류로 본다', () => {
    expect(
      isParticipantErrorField({ kind: 'field', field: 'participants' }),
    ).toBe(true);
    expect(
      isParticipantErrorField({ kind: 'item', key: 'item-1:participants' }),
    ).toBe(true);
    expect(isParticipantErrorField({ kind: 'field', field: 'payer' })).toBe(
      false,
    );
    expect(isParticipantErrorField({ kind: 'item', key: 'item-1:name' })).toBe(
      false,
    );
  });
});

describe('getItemScrollKey', () => {
  it('품목 참여자 오류는 품목명 칸으로 스크롤한다', () => {
    expect(getItemScrollKey('item-1:participants')).toBe('item-1:name');
    expect(getItemScrollKey('item-1:amount')).toBe('item-1:amount');
  });
});

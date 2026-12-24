import { EXPENSE_NAME_MAX_LENGTH } from '@/features/expense/shared/expenseValidation';
import type { ReceiptRecognition } from '@/features/expense/receipt/receiptRecognitionSchema';
import type { ExpenseItemInput } from '@/features/expense/shared/expenseItemValidation';
import { CURRENCY_CODES, type Currency } from '@/shared/currency';

import type { ReceiptSplitType } from '@/features/expense/receipt/services/receiptRecognitionApi';

export type ScanMode = 'auto' | ReceiptSplitType;

export type ReceiptFormValues = {
  name?: string;
  paidDate?: string;
  currency?: Currency;
  amount?: string;
  discount?: string;
};

function toCurrency(value: string | null): Currency | undefined {
  return CURRENCY_CODES.find((code) => code === value);
}

// 서버 금액 "1100.00"을 입력란 형식으로 바꾼다. 소수부가 0이면 정수만 남긴다
function toMoneyInput(value: string | null): string | undefined {
  if (value === null || !/^\d+\.\d{2}$/.test(value)) return undefined;
  return value.endsWith('.00') ? value.slice(0, -3) : value;
}

function isValidPaidDate(value: string | null, today: string): value is string {
  if (value === null || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().startsWith(value) &&
    value <= today
  );
}

// 인식 결과 중 폼에 넣을 수 있는 값만 고른다. 읽지 못한 값은 교체 시 기본값으로 초기화한다
export function toReceiptFormValues(
  recognition: ReceiptRecognition,
  today: string,
  splitType: ReceiptSplitType = 'BY_ITEM',
): ReceiptFormValues {
  const values: ReceiptFormValues = {};
  const name = recognition.name?.trim();
  if (name) values.name = name.slice(0, EXPENSE_NAME_MAX_LENGTH);
  if (isValidPaidDate(recognition.paidDate, today))
    values.paidDate = recognition.paidDate;
  const currency = toCurrency(recognition.currency);
  if (currency) values.currency = currency;
  const amount = toMoneyInput(recognition.amount);
  if (amount !== undefined) values.amount = amount;
  // 1/N 지출에는 할인을 넣을 수 없어 인식된 할인을 쓰지 않는다.
  const discount =
    splitType === 'EQUAL'
      ? undefined
      : toMoneyInput(recognition.discountAmount);
  if (discount !== undefined || amount !== undefined) {
    values.discount = discount && discount !== '0' ? discount : '';
  }
  return values;
}

export function getReceiptSplitType(
  itemCount: number,
  mode: ScanMode,
): ReceiptSplitType {
  return mode === 'auto' ? (itemCount > 1 ? 'BY_ITEM' : 'EQUAL') : mode;
}

export function hasReceiptFormValues(values: ReceiptFormValues) {
  return Object.keys(values).length > 0;
}

export function toReceiptItems(
  items: ReceiptRecognition['items'],
  createId: () => string,
): ExpenseItemInput[] {
  return items.map((item) => ({
    id: createId(),
    name: item.name ?? '',
    amount: toMoneyInput(item.amount) ?? '',
    discount: toMoneyInput(item.discountAmount) ?? '',
    participantIds: [],
  }));
}

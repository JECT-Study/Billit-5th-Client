import { useState } from 'react';

import type { ExpenseItemInput } from '@/features/expense/shared/expenseItemValidation';
import { useExpenseItems } from '@/features/expense/shared/hooks/useExpenseItems';
import { useExpenseParticipants } from '@/features/expense/shared/hooks/useExpenseParticipants';
import type { TripDetail } from '@/features/trip/tripDetailSchema';
import type { Currency } from '@/shared/currency';
import { toDateString } from '@/shared/ui/DatePicker';

export type ExpenseSplitType = 'EQUAL' | 'BY_ITEM';

export type ExpenseFormInitialValues = {
  splitType: ExpenseSplitType;
  name: string;
  amount: string;
  discount: string;
  currency: Currency;
  paidDate: string;
  payment: string;
  payerId: string;
  participantIds: string[];
  items: ExpenseItemInput[];
};

const DEFAULT_PAYMENT = '현금';

// 지출 등록과 수정이 같이 쓰는 입력값이다. initial은 처음 렌더링할 때만 읽는다.
export function useExpenseFormFields(
  trip: TripDetail | undefined,
  initial?: ExpenseFormInitialValues,
) {
  const participantForm = useExpenseParticipants(
    trip,
    initial
      ? { participantIds: initial.participantIds, payerId: initial.payerId }
      : undefined,
  );
  const itemForm = useExpenseItems(
    participantForm.participants,
    initial?.items,
  );
  const [splitType, setSplitType] = useState<ExpenseSplitType>(
    initial?.splitType ?? 'EQUAL',
  );
  const [name, setName] = useState(initial?.name ?? '');
  const [amount, setAmount] = useState(initial?.amount ?? '');
  const [discount, setDiscount] = useState(initial?.discount ?? '');
  const [payment, setPayment] = useState(initial?.payment ?? DEFAULT_PAYMENT);
  const [paidDate, setPaidDate] = useState(
    () => initial?.paidDate ?? toDateString(new Date()),
  );
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(
    initial?.currency ?? null,
  );
  // 통화를 고르지 않았으면 여행 기준 통화를 쓴다.
  const currency = selectedCurrency ?? trip?.baseCurrency;

  return {
    participantForm,
    itemForm,
    splitType,
    setSplitType,
    name,
    setName,
    amount,
    setAmount,
    discount,
    setDiscount,
    payment,
    setPayment,
    paidDate,
    setPaidDate,
    currency,
    setCurrency: setSelectedCurrency,
  };
}

export type ExpenseFormFields = ReturnType<typeof useExpenseFormFields>;

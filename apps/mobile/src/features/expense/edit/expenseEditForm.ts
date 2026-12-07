import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import type { PaymentMethod } from '@/features/expense/services/expenseApi';
import type { ExchangeRateOrigin } from '@/features/expense/edit/services/expenseUpdateRequest';

// TODO(EXP-FORM): expense/shared 컴포넌트로 등록 폼과 공통화
export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: '현금',
  CARD: '카드',
  TRAVEL_CARD: '트래블카드',
};

// TODO(EXP-FORM): expense/shared 컴포넌트로 등록 폼과 공통화
export const PAYMENT_METHOD_OPTIONS = [
  PAYMENT_METHOD_LABELS.CASH,
  PAYMENT_METHOD_LABELS.CARD,
  PAYMENT_METHOD_LABELS.TRAVEL_CARD,
];

export type ExpenseEditFormValues = {
  name: string;
  amount: string;
  discount: string;
  currency: ExpenseDetail['currency'];
  paidDate: string;
  payment: string;
  payerId: string;
  participantIds: string[];
  exchangeRate: string;
  exchangeRateSource: ExpenseDetail['exchangeRateSource'];
  exchangeRateOrigin: ExchangeRateOrigin | null;
};

function toMoneyInputValue(amount: string) {
  return amount.endsWith('.00') ? amount.slice(0, -3) : amount;
}

export function toExpenseEditFormValues(
  detail: ExpenseDetail,
): ExpenseEditFormValues {
  return {
    name: detail.name,
    amount: toMoneyInputValue(detail.amount),
    // 할인은 선택 입력이라 0이면 빈칸으로 둔다. 1/N 지출은 예전에 저장한 할인이 있어도 다시 보낼 수 없어 비운다.
    discount:
      detail.splitType === 'EQUAL' || detail.discountAmount === '0.00'
        ? ''
        : toMoneyInputValue(detail.discountAmount),
    currency: detail.currency,
    paidDate: detail.paidDate,
    payment: PAYMENT_METHOD_LABELS[detail.paymentMethod],
    payerId: detail.payerTripMemberId,
    participantIds: detail.shares.map((share) => share.tripMemberId),
    exchangeRate: detail.exchangeRate,
    exchangeRateSource: detail.exchangeRateSource,
    exchangeRateOrigin:
      detail.exchangeRateProvider && detail.exchangeRateBaseDate
        ? {
            provider: detail.exchangeRateProvider,
            baseDate: detail.exchangeRateBaseDate,
          }
        : null,
  };
}

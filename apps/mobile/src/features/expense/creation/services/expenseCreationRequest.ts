import { makeExpenseItemRequests } from './expenseItemRequest';
import type { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import { decimalString } from '@/features/expense/shared/expenseCalculation';
import type {
  ExpenseRequest,
  PaymentMethod,
} from '@/features/expense/services/expenseApi';
import type { Currency } from '@/shared/currency';
import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';

export type ExpenseCreationInput = {
  name: string;
  currency: Currency;
  paidDate: string;
  payment: string;
  payerId: string;
  paidAmount: bigint;
  discountAmount: bigint;
  rate: bigint;
  referenceRate: Pick<ReferenceExchangeRate, 'provider' | 'baseDate'> | null;
} & (
  | { splitType: 'EQUAL'; participantIds: string[] }
  | {
      splitType: 'BY_ITEM';
      itemResult: ReturnType<typeof validateExpenseItems>;
    }
);

export function toPaymentMethod(payment: string): PaymentMethod {
  if (payment === '카드') return 'CARD';
  if (payment === '현금') return 'CASH';
  return 'TRAVEL_CARD';
}

export function makeExpenseCreationRequest(
  input: ExpenseCreationInput,
): ExpenseRequest {
  const paymentMethod = toPaymentMethod(input.payment);
  const rate = decimalString(input.rate);
  const common = {
    name: input.name.trim(),
    currency: input.currency,
    paidDate: input.paidDate,
    paymentMethod,
    payerTripMemberId: input.payerId,
    amount: decimalString(input.paidAmount),
    discountAmount: decimalString(input.discountAmount),
    exchangeRate: rate,
    ...(input.currency !== 'KRW' && input.referenceRate
      ? {
          exchangeRateSource: 'AUTO' as const,
          exchangeRateProvider: input.referenceRate.provider,
          exchangeRateBaseDate: input.referenceRate.baseDate,
        }
      : { exchangeRateSource: 'MANUAL' as const }),
  };
  return input.splitType === 'BY_ITEM'
    ? {
        ...common,
        splitType: 'BY_ITEM',
        items: makeExpenseItemRequests(input.itemResult),
      }
    : {
        ...common,
        splitType: 'EQUAL',
        // 서버는 1/N 지출의 0이 아닌 할인을 400으로 거절한다.
        discountAmount: '0.00',
        tripMemberIds: input.participantIds,
      };
}

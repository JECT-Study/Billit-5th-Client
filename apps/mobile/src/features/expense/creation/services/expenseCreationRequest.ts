import { decimalString } from '@/features/expense/shared/expenseCalculation';
import type {
  ExpenseRequest,
  PaymentMethod,
} from '@/features/expense/services/expenseApi';
import type { Currency } from '@/shared/currency';
import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';

type ExpenseCreationInput = {
  name: string;
  currency: Currency;
  paidDate: string;
  payment: string;
  payerId: string;
  paidAmount: bigint;
  discountAmount: bigint;
  rate: bigint;
  referenceRate: Pick<ReferenceExchangeRate, 'provider' | 'baseDate'> | null;
  isManualRateChanged: boolean;
  participantIds: string[];
};

export function toPaymentMethod(payment: string): PaymentMethod {
  if (payment === '카드') return 'CARD';
  if (payment === '현금') return 'CASH';
  return 'TRAVEL_CARD';
}

export function makeExpenseCreationRequest(
  input: ExpenseCreationInput,
): ExpenseRequest {
  return {
    name: input.name.trim(),
    splitType: 'EQUAL',
    currency: input.currency,
    paidDate: input.paidDate,
    paymentMethod: toPaymentMethod(input.payment),
    payerTripMemberId: input.payerId,
    amount: decimalString(input.paidAmount),
    discountAmount: decimalString(input.discountAmount),
    exchangeRate: decimalString(input.rate),
    ...(input.currency !== 'KRW' &&
    !input.isManualRateChanged &&
    input.referenceRate
      ? {
          exchangeRateSource: 'AUTO' as const,
          exchangeRateProvider: input.referenceRate.provider,
          exchangeRateBaseDate: input.referenceRate.baseDate,
        }
      : { exchangeRateSource: 'MANUAL' as const }),
    tripMemberIds: input.participantIds,
  };
}

import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';
import {
  makeExpenseCreationRequest,
  type ExpenseCreationInput,
} from '@/features/expense/creation/services/expenseCreationRequest';

export type ExchangeRateOrigin = Pick<
  ReferenceExchangeRate,
  'provider' | 'baseDate'
>;

// 유니온의 각 분배 방식마다 Omit을 적용해 splitType별 필드를 지킨다.
type WithoutReferenceRate<T> = T extends unknown
  ? Omit<T, 'referenceRate'>
  : never;

type ExpenseUpdateInput = WithoutReferenceRate<ExpenseCreationInput> & {
  rateOrigin: ExchangeRateOrigin | null;
};

export function makeExpenseUpdateRequest(input: ExpenseUpdateInput) {
  return makeExpenseCreationRequest({
    ...input,
    referenceRate: input.rateOrigin,
  });
}

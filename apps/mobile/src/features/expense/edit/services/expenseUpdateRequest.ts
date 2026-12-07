import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';
import {
  makeExpenseCreationRequest,
  type ExpenseCreationInput,
} from '@/features/expense/creation/services/expenseCreationRequest';

export type ExchangeRateOrigin = Pick<
  ReferenceExchangeRate,
  'provider' | 'baseDate'
>;

// TODO(EXP-FORM): 품목별 지출 수정을 지원할 때 BY_ITEM 입력도 받는다.
type ExpenseUpdateInput = Omit<
  Extract<ExpenseCreationInput, { splitType: 'EQUAL' }>,
  'referenceRate'
> & {
  rateOrigin: ExchangeRateOrigin | null;
};

export function makeExpenseUpdateRequest({
  rateOrigin,
  ...input
}: ExpenseUpdateInput) {
  return makeExpenseCreationRequest({ ...input, referenceRate: rateOrigin });
}

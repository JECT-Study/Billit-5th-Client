import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';
import { makeExpenseCreationRequest } from '@/features/expense/creation/services/expenseCreationRequest';

export type ExchangeRateOrigin = Pick<
  ReferenceExchangeRate,
  'provider' | 'baseDate'
>;

// TODO(EXP-FORM): 품목별 입력 머지 후 등록 폼과 공통화
type ExpenseUpdateInput = Omit<
  Parameters<typeof makeExpenseCreationRequest>[0],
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

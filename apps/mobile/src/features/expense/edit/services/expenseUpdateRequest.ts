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
  // getEditExchangeRate가 고른 자동 환율 출처. 저장된 출처이거나 다시 조회한 출처다.
  rateOrigin: ExchangeRateOrigin | null;
};

// AUTO/MANUAL 판단과 출처 필드는 등록 요청 변환을 그대로 따른다.
export function makeExpenseUpdateRequest({
  rateOrigin,
  ...input
}: ExpenseUpdateInput) {
  return makeExpenseCreationRequest({ ...input, referenceRate: rateOrigin });
}

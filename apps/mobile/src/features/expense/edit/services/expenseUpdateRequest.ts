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
  savedRateOrigin: ExchangeRateOrigin | null;
  // 통화나 결제일을 바꿔 기준 환율을 다시 조회했을 때만 넣는다.
  referenceRateOrigin?: ExchangeRateOrigin;
};

// AUTO/MANUAL 판단과 출처 필드는 등록 요청 변환이 맡고, 여기서는 어느 출처를 쓸지만 정한다.
export function makeExpenseUpdateRequest({
  savedRateOrigin,
  referenceRateOrigin,
  ...input
}: ExpenseUpdateInput) {
  return makeExpenseCreationRequest({
    ...input,
    referenceRate: referenceRateOrigin ?? savedRateOrigin,
  });
}

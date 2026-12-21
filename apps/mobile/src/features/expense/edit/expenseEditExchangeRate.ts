import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';
import type { ExpenseEditFormValues } from '@/features/expense/edit/expenseEditForm';
import type { ExchangeRateOrigin } from '@/features/expense/edit/services/expenseUpdateRequest';
import { hasChangedReferenceExchangeRate } from '@/features/expense/shared/manualExchangeRate';
import type { Currency } from '@/shared/currency';

type EditExchangeRateInput = {
  initial: Pick<
    ExpenseEditFormValues,
    | 'currency'
    | 'paidDate'
    | 'exchangeRate'
    | 'exchangeRateSource'
    | 'exchangeRateOrigin'
    | 'payerId'
  >;
  currency: Currency;
  paidDate: string;
  payerId: string | null;
  manualRate: string | null;
  referenceRate:
    Pick<ReferenceExchangeRate, 'rate' | 'provider' | 'baseDate'> | undefined;
};

type RateContext = Pick<
  EditExchangeRateInput,
  'initial' | 'currency' | 'paidDate' | 'payerId'
>;

export function shouldFetchEditReferenceRate({
  initial,
  currency,
  paidDate,
  payerId,
}: RateContext) {
  return (
    currency !== 'KRW' &&
    (currency !== initial.currency ||
      paidDate !== initial.paidDate ||
      payerId !== initial.payerId)
  );
}

/**
 * 수정 폼의 환율을 정한다.
 * - 통화, 결제일, 결제자가 저장된 값 그대로면 저장된 환율과 출처를 쓰고 기준 환율을 조회하지 않는다.
 * - 통화, 결제일, 결제자 중 하나라도 바꾸면 결제일 기준 환율을 다시 조회해 그 환율과 출처를 쓴다.
 * - 자동 환율과 다르게 직접 고치면 MANUAL이 된다(등록 화면과 같은 규칙).
 */
export function getEditExchangeRate({
  initial,
  currency,
  paidDate,
  payerId,
  manualRate,
  referenceRate,
}: EditExchangeRateInput) {
  if (currency === 'KRW') {
    return {
      exchangeRate: '1.00',
      shouldFetchReference: false,
      isManualRateChanged: false,
      isRateAuto: false,
      rateOrigin: null,
    };
  }
  const isSavedRateContext = !shouldFetchEditReferenceRate({
    initial,
    currency,
    paidDate,
    payerId,
  });
  const isSavedAuto = initial.exchangeRateSource === 'AUTO';
  const autoRate = isSavedRateContext
    ? isSavedAuto
      ? initial.exchangeRate
      : undefined
    : referenceRate?.rate;
  const autoOrigin: ExchangeRateOrigin | null = isSavedRateContext
    ? isSavedAuto
      ? initial.exchangeRateOrigin
      : null
    : referenceRate
      ? { provider: referenceRate.provider, baseDate: referenceRate.baseDate }
      : null;
  const savedManualRate =
    isSavedRateContext && !isSavedAuto ? initial.exchangeRate : undefined;
  const isManualRateChanged = hasChangedReferenceExchangeRate(
    manualRate,
    autoRate,
  );
  const isRateAuto =
    !isManualRateChanged && autoRate !== undefined && autoOrigin !== null;
  return {
    exchangeRate: manualRate ?? autoRate ?? savedManualRate ?? '',
    shouldFetchReference: !isSavedRateContext,
    isManualRateChanged,
    isRateAuto,
    rateOrigin: isRateAuto ? autoOrigin : null,
  };
}

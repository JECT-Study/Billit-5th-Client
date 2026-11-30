import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';
import type { ExpenseEditFormValues } from '@/features/expense/edit/expenseEditForm';
import type { ExchangeRateOrigin } from '@/features/expense/edit/services/expenseUpdateRequest';
import { hasChangedReferenceExchangeRate } from '@/features/expense/creation/manualExchangeRate';
import type { Currency } from '@/shared/currency';

type EditExchangeRateInput = {
  initial: Pick<
    ExpenseEditFormValues,
    | 'currency'
    | 'paidDate'
    | 'exchangeRate'
    | 'exchangeRateSource'
    | 'exchangeRateOrigin'
  >;
  currency: Currency;
  paidDate: string;
  // 지금 통화·결제일에서 사용자가 직접 입력한 환율
  manualRate: string | null;
  referenceRate:
    Pick<ReferenceExchangeRate, 'rate' | 'provider' | 'baseDate'> | undefined;
};

type RateContext = Pick<
  EditExchangeRateInput,
  'initial' | 'currency' | 'paidDate'
>;

/** 통화와 결제일이 저장된 값과 다르면 기준 환율을 다시 조회한다. 원화는 조회하지 않는다. */
export function shouldFetchEditReferenceRate({
  initial,
  currency,
  paidDate,
}: RateContext) {
  return (
    currency !== 'KRW' &&
    (currency !== initial.currency || paidDate !== initial.paidDate)
  );
}

/**
 * 수정 폼의 환율을 정한다.
 * - 통화와 결제일이 저장된 값 그대로면 저장된 환율과 출처를 쓰고 기준 환율을 조회하지 않는다.
 * - 통화나 결제일을 바꾸면 기준 환율을 다시 조회해 그 환율과 출처를 쓴다.
 * - 자동 환율과 다르게 직접 고치면 MANUAL이 된다(등록 화면과 같은 규칙).
 */
export function getEditExchangeRate({
  initial,
  currency,
  paidDate,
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

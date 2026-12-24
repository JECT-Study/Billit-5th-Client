import { useState } from 'react';
import { useReferenceExchangeRate } from '@/features/expense/shared/hooks/useReferenceExchangeRate';
import {
  getEffectiveManualRate,
  hasChangedReferenceExchangeRate,
  type ManualRate,
} from '@/features/expense/shared/manualExchangeRate';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import {
  getDefaultExchangeRateContextKey,
  useDefaultExchangeRateQuery,
} from '@/features/exchangeRate/hooks/useDefaultExchangeRateQuery';
import type { PaymentMethod } from '@/features/expense/services/expenseApi';
import { PREVIOUS_REFERENCE_RATE_NOTICE } from '@/features/expense/shared/components/ExpenseExchangeRateField';
import { unformatMoneyInput } from '@/features/expense/shared/moneyInput';
import type { Currency } from '@/shared/currency';

type ExpenseExchangeRateParams = {
  currency: Currency | undefined;
  paidDate: string;
  isPayerMe: boolean;
  exchangeMethod: PaymentMethod;
};

export function useExpenseExchangeRate(
  tripId: string | undefined,
  params: ExpenseExchangeRateParams,
) {
  const { currency, paidDate } = params;
  const [manualRate, setManualRate] = useState<ManualRate | null>(null);
  // 결제일은 넣지 않는다. 결제일만 바꾸면 직접 입력하거나 가져온 환율을 유지한다.
  const context = getDefaultExchangeRateContextKey(params);
  const isEnabled = Boolean(currency && currency !== 'KRW');
  const query = useReferenceExchangeRate(currency, paidDate, isEnabled);
  const defaultRate = useDefaultExchangeRateQuery(tripId, params);
  const entered = getEffectiveManualRate(manualRate, context);
  // 내 환율을 확인하지 못했으면 고시 환율로 대신하지 않고 직접 입력하게 한다.
  const isReferenceUsable =
    isEnabled && !defaultRate.data && !defaultRate.isError;
  const referenceRate =
    isReferenceUsable &&
    !hasChangedReferenceExchangeRate(entered, query.data?.rate)
      ? (query.data ?? null)
      : null;
  const exchangeRate =
    currency === 'KRW'
      ? '1.00'
      : (entered ?? defaultRate.data?.rate ?? referenceRate?.rate ?? '');
  const isRateFromUser = isEnabled && !referenceRate && Boolean(exchangeRate);

  function onChangeExchangeRate(value: string) {
    setManualRate({ context, value: unformatMoneyInput(value) });
  }

  function selectPersonalRate(record: PersonalRate) {
    setManualRate({ context, value: record.rate });
  }

  return {
    exchangeRate,
    referenceRate,
    basisLabel: isRateFromUser ? '사용자 등록 기준' : undefined,
    notice:
      referenceRate && referenceRate.baseDate !== paidDate
        ? PREVIOUS_REFERENCE_RATE_NOTICE
        : undefined,
    isError: (isReferenceUsable && query.isError) || defaultRate.isError,
    isFetching: isReferenceUsable && query.isFetching,
    isRateFetching:
      (isReferenceUsable && query.isFetching) || defaultRate.isFetching,
    onChangeExchangeRate,
    selectPersonalRate,
  };
}

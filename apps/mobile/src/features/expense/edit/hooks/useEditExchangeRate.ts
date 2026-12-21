import { useState } from 'react';

import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import { useReferenceExchangeRate } from '@/features/expense/shared/hooks/useReferenceExchangeRate';
import { formatExchangeRateBasis } from '@/features/expense/detail/expenseDetailDisplay';
import type { ExpenseEditFormValues } from '@/features/expense/edit/expenseEditForm';
import {
  getEditExchangeRate,
  shouldFetchEditReferenceRate,
} from '@/features/expense/edit/expenseEditExchangeRate';
import { PREVIOUS_REFERENCE_RATE_NOTICE } from '@/features/expense/shared/components/ExpenseExchangeRateField';
import { unformatMoneyInput } from '@/features/expense/shared/moneyInput';
import type { Currency } from '@/shared/currency';

type EditExchangeRateParams = {
  initial: ExpenseEditFormValues;
  currency: Currency;
  paidDate: string;
  payerId: string | null;
};

/** 수정 폼의 환율 입력란 상태. 등록 폼의 useExpenseExchangeRate와 같은 모양으로 돌려준다. */
export function useEditExchangeRate({
  initial,
  currency,
  paidDate,
  payerId,
}: EditExchangeRateParams) {
  // 직접 입력한 환율은 그때의 통화, 결제일, 결제자에만 쓴다.
  const [manualRate, setManualRate] = useState<{
    context: string;
    value: string;
  } | null>(null);
  const context = `${currency}:${paidDate}:${payerId ?? ''}`;
  const effectiveManualRate =
    manualRate?.context === context ? manualRate.value : null;
  const isReferenceEnabled = shouldFetchEditReferenceRate({
    initial,
    currency,
    paidDate,
    payerId,
  });
  const referenceRate = useReferenceExchangeRate(
    currency,
    paidDate,
    isReferenceEnabled,
  );
  const { exchangeRate, shouldFetchReference, isRateAuto, rateOrigin } =
    getEditExchangeRate({
      initial,
      currency,
      paidDate,
      payerId,
      manualRate: effectiveManualRate,
      referenceRate: isReferenceEnabled ? referenceRate.data : undefined,
    });
  const isFetching = shouldFetchReference && referenceRate.isFetching;

  function onChangeExchangeRate(value: string) {
    setManualRate({ context, value: unformatMoneyInput(value) });
  }
  function selectPersonalRate(record: PersonalRate) {
    setManualRate({ context, value: record.rate });
  }

  return {
    exchangeRate,
    referenceRate: null,
    basisLabel: formatExchangeRateBasis({
      currency,
      exchangeRateSource: isRateAuto ? 'AUTO' : 'MANUAL',
      exchangeRateProvider: rateOrigin?.provider ?? null,
      exchangeRateBaseDate: rateOrigin?.baseDate ?? null,
    }),
    notice:
      isRateAuto && rateOrigin && rateOrigin.baseDate !== paidDate
        ? PREVIOUS_REFERENCE_RATE_NOTICE
        : undefined,
    isError: shouldFetchReference && referenceRate.isError,
    isFetching,
    isRateFetching: isFetching,
    rateOrigin,
    onChangeExchangeRate,
    selectPersonalRate,
  };
}

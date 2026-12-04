import { useState } from 'react';
import { useReferenceExchangeRate } from './useReferenceExchangeRate';
import { hasChangedReferenceExchangeRate } from '@/features/expense/creation/manualExchangeRate';
import { unformatMoneyInput } from '@/features/expense/shared/moneyInput';
import type { Currency } from '@/shared/currency';

export function useExpenseExchangeRate(
  currency: Currency | undefined,
  paidDate: string,
) {
  const [manualRate, setManualRate] = useState<{
    context: string;
    value: string;
  } | null>(null);
  const context = `${currency ?? ''}:${paidDate}`;
  const isEnabled = Boolean(currency && currency !== 'KRW');
  const query = useReferenceExchangeRate(currency, paidDate, isEnabled);
  const entered = manualRate?.context === context ? manualRate.value : null;
  const referenceRate =
    isEnabled && !hasChangedReferenceExchangeRate(entered, query.data?.rate)
      ? (query.data ?? null)
      : null;
  const exchangeRate =
    currency === 'KRW' ? '1.00' : (entered ?? referenceRate?.rate ?? '');

  function onChangeExchangeRate(value: string) {
    setManualRate({ context, value: unformatMoneyInput(value) });
  }

  return {
    exchangeRate,
    referenceRate,
    isError: isEnabled && query.isError,
    isFetching: isEnabled && query.isFetching,
    onChangeExchangeRate,
  };
}

import { skipToken, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import {
  canUsePersonalExchangeRate,
  selectDefaultExchangeRate,
} from '@/features/exchangeRate/exchangeRateCalculation';
import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import { getExchangeRates } from '@/features/exchangeRate/services/exchangeRateApi';
import type { PaymentMethod } from '@/features/expense/services/expenseApi';
import type { Currency } from '@/shared/currency';

const DEFAULT_RATE_SOURCE_SIZE = 100;

type DefaultExchangeRateParams = {
  currency: Currency | undefined;
  paidDate: string;
  isPayerMe: boolean;
  exchangeMethod: PaymentMethod;
};

type PinnedPaidDate = { contextKey: string; paidDate: string };

// TODO: 결제일 변경 시 재적용 여부가 정해지면(Docs #159) 결제일도 재적용 조건에 넣는다.
export function pinPaidDate(
  previous: PinnedPaidDate,
  contextKey: string,
  paidDate: string,
): PinnedPaidDate {
  return previous.contextKey === contextKey
    ? previous
    : { contextKey, paidDate };
}

export function getDefaultExchangeRateContextKey({
  currency,
  isPayerMe,
  exchangeMethod,
}: Omit<DefaultExchangeRateParams, 'paidDate'>) {
  return `${currency ?? ''}:${exchangeMethod}:${isPayerMe ? 'me' : 'other'}`;
}

export function useDefaultExchangeRateQuery(
  tripId: string | undefined,
  params: DefaultExchangeRateParams,
) {
  const { currency, paidDate, isPayerMe, exchangeMethod } = params;
  const contextKey = getDefaultExchangeRateContextKey(params);
  const [pinned, setPinned] = useState<PinnedPaidDate>({
    contextKey,
    paidDate,
  });
  const current = pinPaidDate(pinned, contextKey, paidDate);
  if (current !== pinned) setPinned(current);

  const personalCurrency =
    tripId &&
    canUsePersonalExchangeRate(currency, {
      isPayerMe,
      paymentMethod: exchangeMethod,
    })
      ? currency
      : null;
  const query = useQuery({
    queryKey: exchangeRateKeys.defaultRate(
      tripId ?? '',
      personalCurrency ?? undefined,
    ),
    queryFn:
      tripId && personalCurrency
        ? () =>
            getExchangeRates(tripId, {
              currency: personalCurrency,
              size: DEFAULT_RATE_SOURCE_SIZE,
            })
        : skipToken,
    retry: false,
  });

  const data =
    personalCurrency && query.data
      ? selectDefaultExchangeRate(query.data.data, {
          currency: personalCurrency,
          paidDate: current.paidDate,
        })
      : null;

  return { data, isFetching: personalCurrency !== null && query.isFetching };
}

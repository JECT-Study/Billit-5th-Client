import { useState } from 'react';

import { useDefaultExchangeRateQuery } from '@/features/exchangeRate/hooks/useDefaultExchangeRateQuery';
import { useExpenseExchangeRate } from './useExpenseExchangeRate';
import { useReferenceExchangeRate } from '@/features/expense/shared/hooks/useReferenceExchangeRate';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn(),
}));

jest.mock('@/features/expense/shared/hooks/useReferenceExchangeRate', () => ({
  useReferenceExchangeRate: jest.fn(),
}));

jest.mock('@/features/exchangeRate/hooks/useDefaultExchangeRateQuery', () => ({
  ...jest.requireActual(
    '@/features/exchangeRate/hooks/useDefaultExchangeRateQuery',
  ),
  useDefaultExchangeRateQuery: jest.fn(),
}));

const params = {
  currency: 'USD' as const,
  paidDate: '2026-12-01',
  isPayerMe: true,
  exchangeMethod: 'CASH' as const,
};

const referenceRate = {
  currency: 'USD' as const,
  rate: '1450.12',
  provider: 'ECB',
  baseDate: '2026-12-01',
};

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useState).mockReturnValue([null, jest.fn()]);
  jest.mocked(useReferenceExchangeRate).mockReturnValue({
    data: referenceRate,
    isError: false,
    isFetching: false,
  } as never);
});

it('내 환율이 없으면 고시 환율을 적용한다', () => {
  jest.mocked(useDefaultExchangeRateQuery).mockReturnValue({
    data: null,
    isFetching: false,
    isError: false,
  });
  const result = useExpenseExchangeRate('trip-1', params);

  expect(result.exchangeRate).toBe('1450.12');
  expect(result.referenceRate).toEqual(referenceRate);
  expect(result.isError).toBe(false);
});

it('내 환율 조회에 실패하면 고시 환율을 넣지 않고 실패 문구를 띄운다', () => {
  jest.mocked(useDefaultExchangeRateQuery).mockReturnValue({
    data: null,
    isFetching: false,
    isError: true,
  });
  const result = useExpenseExchangeRate('trip-1', params);

  expect(result.exchangeRate).toBe('');
  expect(result.referenceRate).toBeNull();
  expect(result.isError).toBe(true);
  expect(result.basisLabel).toBeUndefined();
});

it('내 환율 조회에 실패해도 직접 입력한 환율은 그대로 쓴다', () => {
  jest.mocked(useDefaultExchangeRateQuery).mockReturnValue({
    data: null,
    isFetching: false,
    isError: true,
  });
  jest
    .mocked(useState)
    .mockReturnValue([{ context: 'USD:CASH:me', value: '1400.00' }, jest.fn()]);
  const result = useExpenseExchangeRate('trip-1', params);

  expect(result.exchangeRate).toBe('1400.00');
  expect(result.referenceRate).toBeNull();
});

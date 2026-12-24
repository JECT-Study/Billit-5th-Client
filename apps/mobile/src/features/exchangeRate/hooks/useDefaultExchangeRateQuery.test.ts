import { skipToken, useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import type { PersonalRate } from '@/features/exchangeRate/exchangeRateSchema';
import {
  getDefaultExchangeRateContextKey,
  pinPaidDate,
  useDefaultExchangeRateQuery,
} from '@/features/exchangeRate/hooks/useDefaultExchangeRateQuery';
import { getAllExchangeRates } from '@/features/exchangeRate/services/exchangeRateApi';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useState: jest.fn(),
}));

jest.mock('@tanstack/react-query', () => ({
  skipToken: Symbol('skipToken'),
  useQuery: jest.fn(),
}));

jest.mock('@/features/exchangeRate/services/exchangeRateApi', () => ({
  getAllExchangeRates: jest.fn(),
}));

function record(overrides: Partial<PersonalRate>): PersonalRate {
  return {
    exchangeRateId: '1',
    currency: 'JPY',
    rate: '9.00',
    exchangeMethod: 'CASH',
    exchangeDate: '2026-11-05',
    createdAt: '2026-11-05T00:00:00Z',
    ...overrides,
  };
}

const records = [
  record({ exchangeRateId: '1', rate: '9.05', exchangeDate: '2026-11-05' }),
  record({
    exchangeRateId: '2',
    rate: '9.06',
    exchangeDate: '2026-11-06',
    createdAt: '2026-11-06T00:00:00Z',
  }),
];

const baseParams = {
  currency: 'JPY' as const,
  paidDate: '2026-11-05',
  isPayerMe: true,
  exchangeMethod: 'CASH' as const,
};

const setPinned = jest.fn();

function mockPinned(
  params: Parameters<typeof useDefaultExchangeRateQuery>[1],
  pinned = {
    contextKey: getDefaultExchangeRateContextKey(params),
    paidDate: params.paidDate,
  },
) {
  jest.mocked(useState).mockReturnValue([pinned, setPinned]);
  return params;
}

function getLastQueryOptions() {
  return jest.mocked(useQuery).mock.lastCall?.[0];
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useQuery).mockReturnValue({
    data: records,
    isFetching: false,
  } as never);
});

it('통화별 키로 내 환율을 조회하고 같은 결제일 기록을 기본 환율로 고른다', async () => {
  const params = mockPinned(baseParams);
  const result = useDefaultExchangeRateQuery('trip-1', params);
  const options = getLastQueryOptions();

  expect(options?.queryKey).toEqual(
    exchangeRateKeys.defaultRate('trip-1', 'JPY'),
  );
  await (options?.queryFn as () => Promise<unknown>)();
  expect(getAllExchangeRates).toHaveBeenCalledWith('trip-1', 'JPY');
  expect(result.data?.rate).toBe('9.05');
});

it('통화를 바꾸면 다른 키로 다시 조회한다', () => {
  const jpyParams = mockPinned(baseParams);
  useDefaultExchangeRateQuery('trip-1', jpyParams);
  const jpy = getLastQueryOptions();

  const usdParams = mockPinned(
    { ...baseParams, currency: 'USD' },
    {
      contextKey: getDefaultExchangeRateContextKey(baseParams),
      paidDate: '2026-11-05',
    },
  );
  useDefaultExchangeRateQuery('trip-1', usdParams);
  const usd = getLastQueryOptions();

  expect(usd?.queryKey).toEqual(exchangeRateKeys.defaultRate('trip-1', 'USD'));
  expect(usd?.queryKey).not.toEqual(jpy?.queryKey);
});

it.each([
  { label: '카드 결제', overrides: { exchangeMethod: 'CARD' as const } },
  { label: '다른 사람 결제', overrides: { isPayerMe: false } },
  { label: '원화 결제', overrides: { currency: 'KRW' as const } },
])('$label이면 조회하지 않고 null을 돌려준다', ({ overrides }) => {
  const params = mockPinned({ ...baseParams, ...overrides });
  const result = useDefaultExchangeRateQuery('trip-1', params);
  const options = getLastQueryOptions();

  expect(options?.queryFn).toBe(skipToken);
  expect(result.data).toBeNull();
});

it('수단이나 결제자가 바뀌면 현재 결제일로 기본 환율을 다시 적용한다', () => {
  const previous = {
    contextKey: getDefaultExchangeRateContextKey(baseParams),
    paidDate: '2026-11-05',
  };

  for (const overrides of [
    { exchangeMethod: 'TRAVEL_CARD' as const },
    { isPayerMe: false },
  ]) {
    const params = { ...baseParams, ...overrides, paidDate: '2026-11-06' };
    const next = pinPaidDate(
      previous,
      getDefaultExchangeRateContextKey(params),
      params.paidDate,
    );
    expect(next).toEqual({
      contextKey: getDefaultExchangeRateContextKey(params),
      paidDate: '2026-11-06',
    });
  }
  const params = mockPinned(
    { ...baseParams, exchangeMethod: 'TRAVEL_CARD', paidDate: '2026-11-06' },
    previous,
  );
  const result = useDefaultExchangeRateQuery('trip-1', params);
  expect(setPinned).toHaveBeenCalledWith(
    expect.objectContaining({ paidDate: '2026-11-06' }),
  );
  expect(result.data?.rate).toBe('9.06');
});

it('결제일만 바뀌면 처음 적용한 기본 환율을 유지한다', () => {
  const pinned = {
    contextKey: getDefaultExchangeRateContextKey(baseParams),
    paidDate: '2026-11-05',
  };

  expect(pinPaidDate(pinned, pinned.contextKey, '2026-11-06')).toBe(pinned);
  const params = mockPinned({ ...baseParams, paidDate: '2026-11-06' }, pinned);
  const result = useDefaultExchangeRateQuery('trip-1', params);
  const options = getLastQueryOptions();
  expect(setPinned).not.toHaveBeenCalled();
  expect(options?.queryKey).toEqual(
    exchangeRateKeys.defaultRate('trip-1', 'JPY'),
  );
  expect(result.data?.rate).toBe('9.05');
});

it('내 환율 조회에 실패하면 기본 환율 없이 실패 상태를 알린다', () => {
  jest.mocked(useQuery).mockReturnValue({
    data: undefined,
    isFetching: false,
    isError: true,
  } as never);
  const result = useDefaultExchangeRateQuery('trip-1', mockPinned(baseParams));

  expect(result.data).toBeNull();
  expect(result.isError).toBe(true);
});

it('내 환율을 쓸 수 없는 지출이면 조회 실패로 보지 않는다', () => {
  jest.mocked(useQuery).mockReturnValue({
    data: undefined,
    isFetching: false,
    isError: true,
  } as never);
  const result = useDefaultExchangeRateQuery(
    'trip-1',
    mockPinned({ ...baseParams, exchangeMethod: 'CARD' }),
  );

  expect(result.isError).toBe(false);
});

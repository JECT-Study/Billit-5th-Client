import { AxiosError } from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  getCreateExchangeRateErrorMessage,
  useCreateExchangeRateMutation,
} from '@/features/exchangeRate/hooks/useCreateExchangeRateMutation';
import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import { createExchangeRate } from '@/features/exchangeRate/services/exchangeRateApi';

jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock('@/features/exchangeRate/services/exchangeRateApi', () => ({
  createExchangeRate: jest.fn(),
}));

function toApiError(status: number, code: string, message = '오류') {
  return new AxiosError('error', undefined, undefined, undefined, {
    status,
    data: { code, message },
  } as never);
}

const input = {
  currency: 'JPY',
  rate: '9.12',
  exchangeMethod: 'CASH',
  exchangeDate: '2026-11-05',
} as const;

beforeEach(() => {
  jest.resetAllMocks();
});

it('중복 등록(409)은 안내 문구로 바꾼다', () => {
  expect(
    getCreateExchangeRateErrorMessage(
      toApiError(409, 'EXCHANGE_RATE_DUPLICATED'),
    ),
  ).toBe('이미 같은 환율이 등록되어 있어요');
});

it('그 밖의 오류는 서버 메시지나 기본 문구를 쓴다', () => {
  expect(
    getCreateExchangeRateErrorMessage(
      toApiError(400, 'COMMON_INVALID_REQUEST', '환율을 확인해주세요.'),
    ),
  ).toBe('환율을 확인해주세요.');
  expect(getCreateExchangeRateErrorMessage(new Error('network'))).toBe(
    '환율을 등록하지 못했어요. 다시 시도해주세요.',
  );
});

it('등록에 성공하면 해당 여행의 환율 쿼리를 무효화한다', async () => {
  const invalidateQueries = jest.fn();
  jest.mocked(useQueryClient).mockReturnValue({ invalidateQueries } as never);

  useCreateExchangeRateMutation('trip-1');

  const options = jest.mocked(useMutation).mock.calls[0]?.[0];
  const mutationFn = options?.mutationFn as (
    value: typeof input,
  ) => Promise<unknown>;
  const onSuccess = options?.onSuccess as unknown as () => Promise<unknown>;

  await mutationFn(input);
  await onSuccess();

  expect(createExchangeRate).toHaveBeenCalledWith('trip-1', input);
  expect(invalidateQueries).toHaveBeenCalledWith({
    queryKey: exchangeRateKeys.all('trip-1'),
  });
});

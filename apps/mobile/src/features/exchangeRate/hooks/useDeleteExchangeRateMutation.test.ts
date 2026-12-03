import { AxiosError } from 'axios';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  deleteExchangeRateIgnoringNotFound,
  deleteExchangeRates,
  useDeleteExchangeRateMutation,
} from '@/features/exchangeRate/hooks/useDeleteExchangeRateMutation';
import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import { deleteExchangeRate } from '@/features/exchangeRate/services/exchangeRateApi';

jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock('@/features/exchangeRate/services/exchangeRateApi', () => ({
  deleteExchangeRate: jest.fn(),
}));

function toApiError(status: number, code: string) {
  return new AxiosError('error', undefined, undefined, undefined, {
    status,
    data: { code, message: '오류' },
  } as never);
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe('deleteExchangeRateIgnoringNotFound', () => {
  it('이미 삭제된 환율(404)은 성공으로 처리한다', async () => {
    jest
      .mocked(deleteExchangeRate)
      .mockRejectedValue(toApiError(404, 'COMMON_NOT_FOUND'));

    await expect(
      deleteExchangeRateIgnoringNotFound('trip-1', '5'),
    ).resolves.toBeUndefined();
    expect(deleteExchangeRate).toHaveBeenCalledWith('trip-1', '5');
  });

  it('그 밖의 오류는 그대로 전달한다', async () => {
    const error = toApiError(403, 'COMMON_FORBIDDEN');
    jest.mocked(deleteExchangeRate).mockRejectedValue(error);

    await expect(
      deleteExchangeRateIgnoringNotFound('trip-1', '5'),
    ).rejects.toBe(error);
  });
});

describe('deleteExchangeRates', () => {
  it('여러 건을 병렬로 지우고 실패한 ID만 돌려준다', async () => {
    const deleteOne = jest.fn((id: string) =>
      id === '2' ? Promise.reject(new Error('fail')) : Promise.resolve(),
    );

    await expect(
      deleteExchangeRates(['1', '2', '3'], deleteOne),
    ).resolves.toEqual(['2']);
    expect(deleteOne).toHaveBeenCalledTimes(3);
  });

  it('404만 받은 경우 실패로 남기지 않는다', async () => {
    jest
      .mocked(deleteExchangeRate)
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(toApiError(404, 'COMMON_NOT_FOUND'));

    await expect(
      deleteExchangeRates(['1', '2'], (id) =>
        deleteExchangeRateIgnoringNotFound('trip-1', id),
      ),
    ).resolves.toEqual([]);
  });
});

describe('useDeleteExchangeRateMutation', () => {
  it('요청이 끝나면 해당 여행의 환율 쿼리를 무효화한다', async () => {
    const invalidateQueries = jest.fn();
    jest.mocked(useQueryClient).mockReturnValue({ invalidateQueries } as never);

    useDeleteExchangeRateMutation('trip-1');

    const options = jest.mocked(useMutation).mock.calls[0]?.[0];
    const mutationFn = options?.mutationFn as (id: string) => Promise<void>;
    const onSettled = options?.onSettled as unknown as () => Promise<unknown>;

    await mutationFn('5');
    await onSettled();

    expect(options).toMatchObject({ retry: false });
    expect(deleteExchangeRate).toHaveBeenCalledWith('trip-1', '5');
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: exchangeRateKeys.all('trip-1'),
    });
  });
});

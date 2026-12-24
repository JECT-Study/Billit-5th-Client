import { useMutation, useQueryClient } from '@tanstack/react-query';

import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import type { ExchangeRateInput } from '@/features/exchangeRate/exchangeRateSchema';
import { createExchangeRate } from '@/features/exchangeRate/services/exchangeRateApi';
import { parseApiError } from '@/lib/apiError';

export function getCreateExchangeRateErrorMessage(error: unknown) {
  const apiError = parseApiError(error);
  if (apiError?.code === 'EXCHANGE_RATE_DUPLICATED')
    return '이미 같은 환율이 등록되어 있어요';
  return apiError?.message ?? '환율을 등록하지 못했어요. 다시 시도해주세요.';
}

export function useCreateExchangeRateMutation(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ExchangeRateInput) => createExchangeRate(tripId, input),
    retry: false,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: exchangeRateKeys.all(tripId),
      }),
  });
}

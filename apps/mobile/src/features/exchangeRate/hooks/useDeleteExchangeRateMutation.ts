import { useMutation, useQueryClient } from '@tanstack/react-query';

import { exchangeRateKeys } from '@/features/exchangeRate/exchangeRateKeys';
import { deleteExchangeRate } from '@/features/exchangeRate/services/exchangeRateApi';
import { parseApiError } from '@/lib/apiError';

// 이미 삭제됐거나 다른 기기에서 지운 기록은 404를 받는다
export async function deleteExchangeRateIgnoringNotFound(
  tripId: string,
  exchangeRateId: string,
) {
  try {
    await deleteExchangeRate(tripId, exchangeRateId);
  } catch (error) {
    if (parseApiError(error)?.status === 404) return;
    throw error;
  }
}

export async function deleteExchangeRates(
  exchangeRateIds: string[],
  deleteOne: (exchangeRateId: string) => Promise<void>,
) {
  const results = await Promise.allSettled(exchangeRateIds.map(deleteOne));
  return exchangeRateIds.filter(
    (_id, index) => results[index].status === 'rejected',
  );
}

export function useDeleteExchangeRateMutation(tripId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (exchangeRateId: string) =>
      deleteExchangeRateIgnoringNotFound(tripId, exchangeRateId),
    retry: false,
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: exchangeRateKeys.all(tripId),
      }),
  });
}

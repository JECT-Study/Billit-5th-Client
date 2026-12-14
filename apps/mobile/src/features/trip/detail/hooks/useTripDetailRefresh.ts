import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { expenseKeys } from '@/features/expense/expenseKeys';
import { settlementKeys } from '@/features/settlement/settlementKeys';
import { tripKeys } from '@/features/trip/tripKeys';

export function useTripDetailRefresh(tripId: string) {
  const queryClient = useQueryClient();
  const [isRefreshing, setIsRefreshing] = useState(false);

  function refresh() {
    setIsRefreshing(true);
    const queryKeys = [
      tripKeys.detail(tripId),
      expenseKeys.trip(tripId),
      [...settlementKeys.lists(), tripId],
    ];
    void Promise.all(
      queryKeys.map((queryKey) =>
        queryClient.refetchQueries({ queryKey, type: 'active' }),
      ),
    ).finally(() => setIsRefreshing(false));
  }

  return { isRefreshing, refresh };
}

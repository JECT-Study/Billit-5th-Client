import { useMutation, useQueryClient } from '@tanstack/react-query';

import { leaveTrip } from '@/features/trip/services/tripApi';
import { tripKeys } from '@/features/trip/tripKeys';

export function useLeaveTripMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: leaveTrip,
    retry: false,
    onSuccess: (_data, tripId) => {
      queryClient.removeQueries({ queryKey: tripKeys.detail(tripId) });
      return queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
    },
  });
}

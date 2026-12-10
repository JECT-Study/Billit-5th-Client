import { useMutation, useQueryClient } from '@tanstack/react-query';

import { trackEvent } from '@/lib/analytics';

import { tripKeys } from '@/features/trip/tripKeys';
import { createTrip } from '@/features/trip/services/tripApi';

export function useCreateTripMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createTrip,
    retry: false,
    onSuccess: (_trip, { request }) => {
      trackEvent('create_trip', { participant_count: request.memberCapacity });
      return queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
    },
  });
}

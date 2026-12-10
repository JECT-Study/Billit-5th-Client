import { useMutation, useQueryClient } from '@tanstack/react-query';

import { trackEvent } from '@/lib/analytics';

import { tripKeys } from '@/features/trip/tripKeys';
import { joinTripByInviteCode } from '@/features/trip/services/tripApi';

export function useJoinTripMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: joinTripByInviteCode,
    retry: false,
    onSuccess: () => {
      trackEvent('join_trip', { join_method: 'invite_code' });
      return queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
    },
  });
}

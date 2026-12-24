import { useMutation, useQueryClient } from '@tanstack/react-query';

import { meKeys } from '@/features/settings/meKeys';
import type { Me } from '@/features/settings/meSchema';
import { changeProfileImage } from '@/features/settings/services/meApi';
import { tripKeys } from '@/features/trip/tripKeys';

export function useChangeProfileImageMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: changeProfileImage,
    retry: false,
    onSuccess: ({ profileImageUrl }) => {
      queryClient.setQueryData<Me>(meKeys.profile(), (me) =>
        me ? { ...me, profileImageUrl } : me,
      );
      void queryClient.invalidateQueries({ queryKey: tripKeys.details() });
    },
  });
}

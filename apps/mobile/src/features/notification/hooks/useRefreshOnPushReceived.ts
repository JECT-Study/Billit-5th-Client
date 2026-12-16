import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { notificationKeys } from '@/features/notification/notificationKeys';
import { addPushReceivedListener } from '@/lib/pushNotifications';

export function useRefreshOnPushReceived() {
  const queryClient = useQueryClient();

  useEffect(
    () =>
      addPushReceivedListener(() => {
        // 읽음 요청이 끝나면 새로 받는다. 그 전에 받으면 먼저 반영한 읽음이 풀려 보인다.
        if (queryClient.isMutating({ mutationKey: notificationKeys.read() }))
          return;
        void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
      }),
    [queryClient],
  );
}

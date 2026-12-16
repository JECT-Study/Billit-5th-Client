import { useEffect } from 'react';

import { onSignedIn } from '@/features/auth/services/sessionEvents';
import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';
import { addDevicePushTokenListener } from '@/lib/pushNotifications';

export function usePushTokenRegistration() {
  useEffect(() => {
    const removeSignedInListener = onSignedIn(() => void registerPushToken());
    const removeTokenListener = addDevicePushTokenListener(
      (devicePushToken) => void registerPushToken(devicePushToken),
    );
    void registerPushToken();

    return () => {
      removeSignedInListener();
      removeTokenListener();
    };
  }, []);
}

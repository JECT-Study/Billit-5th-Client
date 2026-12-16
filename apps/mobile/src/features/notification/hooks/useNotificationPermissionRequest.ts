import { useEffect } from 'react';
import { AppState } from 'react-native';

import { requestNotificationPermissionIfNeeded } from '@/features/notification/services/notificationPermission';

// 정산을 확정한 화면에서 바로 묻지 않도록, 앱을 새로 열거나 백그라운드에서 돌아올 때만 확인한다.
export function useNotificationPermissionRequest(isReady: boolean) {
  useEffect(() => {
    if (!isReady) return;
    let hasEnteredBackground = false;
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'background') {
        hasEnteredBackground = true;
      } else if (status === 'active' && hasEnteredBackground) {
        hasEnteredBackground = false;
        void requestNotificationPermissionIfNeeded();
      }
    });
    void requestNotificationPermissionIfNeeded();
    return () => subscription.remove();
  }, [isReady]);
}

import { useEffect } from 'react';
import { AppState } from 'react-native';

import { requestNotificationPermissionIfNeeded } from '@/features/notification/services/notificationPermission';

// 다른 사람이 등록한 지출에 포함됐는지는 앱을 새로 열거나 백그라운드에서 돌아올 때 확인한다.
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

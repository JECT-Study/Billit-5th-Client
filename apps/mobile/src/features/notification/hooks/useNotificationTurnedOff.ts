import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { isNotificationTurnedOff } from '@/features/notification/services/notificationPermission';
import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';

export function useNotificationTurnedOff() {
  const [isTurnedOff, setIsTurnedOff] = useState(false);
  const isTurnedOffRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      let latestCheckId = 0;

      async function check() {
        latestCheckId += 1;
        const checkId = latestCheckId;
        // 확인하지 못하면 마지막으로 확인한 상태를 유지한다.
        const isOff = await isNotificationTurnedOff().catch(() => null);
        if (isOff === null || checkId !== latestCheckId) return;

        if (isTurnedOffRef.current && !isOff) void registerPushToken();
        isTurnedOffRef.current = isOff;
        setIsTurnedOff(isOff);
      }

      void check();
      const subscription = AppState.addEventListener('change', (status) => {
        if (status === 'active') void check();
      });
      return () => {
        latestCheckId += 1;
        subscription.remove();
      };
    }, []),
  );

  return isTurnedOff;
}

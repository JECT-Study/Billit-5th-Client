import { router } from 'expo-router';
import { useEffect, useRef } from 'react';

import { onSessionExpired } from '@/features/auth/services/sessionEvents';
import { useReadNotificationMutation } from '@/features/notification/hooks/useReadNotificationMutation';
import { getNotificationDestination } from '@/features/notification/notificationDestination';
import {
  pushNotificationSchema,
  type PushNotification,
} from '@/features/notification/pushNotificationSchema';
import { claimPush } from '@/features/notification/services/handledPushStorage';
import { isSignedIn } from '@/features/notification/services/notificationSession';
import {
  addPushResponseListener,
  takeLastPushResponse,
  type PushResponse,
} from '@/lib/pushNotifications';

export function useOpenPushNotification(isInTabs: boolean) {
  const { read } = useReadNotificationMutation();
  const readRef = useRef(read);
  const hasEnteredTabsRef = useRef(false);
  const pendingRef = useRef<PushNotification | null>(null);

  function openPending() {
    const notification = pendingRef.current;
    if (!notification || !hasEnteredTabsRef.current) return;
    pendingRef.current = null;

    readRef.current({
      notificationId: notification.notificationId,
      isRead: false,
    });
    const destination = getNotificationDestination({
      ...notification,
      isTripAvailable: true,
    });
    if (destination?.kind === 'screen') router.push(destination.href);
  }
  const openPendingRef = useRef(openPending);

  useEffect(() => {
    readRef.current = read;
    openPendingRef.current = openPending;
  });

  useEffect(() => {
    async function handleResponse({ pushId, data }: PushResponse) {
      const result = pushNotificationSchema.safeParse(data);
      if (!result.success || !(await claimPush(pushId))) return;
      // 로그아웃 상태에서 누른 푸시는 나중에 로그인해도 열리지 않게 버린다.
      if (!(await isSignedIn().catch(() => false))) return;
      pendingRef.current = result.data;
      openPendingRef.current();
    }

    const removeResponseListener = addPushResponseListener(
      (response) => void handleResponse(response),
    );
    const removeSessionListener = onSessionExpired(() => {
      pendingRef.current = null;
      hasEnteredTabsRef.current = false;
    });
    const lastResponse = takeLastPushResponse();
    if (lastResponse) void handleResponse(lastResponse);

    return () => {
      removeResponseListener();
      removeSessionListener();
    };
  }, []);

  // 앱을 새로 켠 경우 여행 목록이 먼저 깔려야 뒤로 가기가 그쪽으로 간다.
  useEffect(() => {
    if (!isInTabs) return;
    hasEnteredTabsRef.current = true;
    openPendingRef.current();
  }, [isInTabs]);
}

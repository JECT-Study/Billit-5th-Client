import type {
  DevicePushToken,
  NotificationPermission,
  PushResponse,
} from '@/lib/pushNotifications';

// 푸시는 앱에서만 쓴다. expo-notifications가 웹 번들에 들어가면 웹 정적 렌더링(eas update)이 깨질 수 있다.
export function getDevicePushToken(): Promise<DevicePushToken | null> {
  return Promise.resolve(null);
}

export function getExpoPushToken(): Promise<string | null> {
  return Promise.resolve(null);
}

export function addDevicePushTokenListener() {
  return () => {};
}

export function getNotificationPermission(): Promise<NotificationPermission> {
  return Promise.reject(new Error('웹에서는 알림 권한을 쓰지 않는다.'));
}

export function requestNotificationPermission(): Promise<NotificationPermission> {
  return getNotificationPermission();
}

export function addPushResponseListener() {
  return () => {};
}

export function takeLastPushResponse(): PushResponse | null {
  return null;
}

export function setUpPushNotifications() {}

export function addPushReceivedListener() {
  return () => {};
}

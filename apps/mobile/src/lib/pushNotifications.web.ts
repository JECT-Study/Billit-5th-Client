import type { DevicePushToken } from '@/lib/pushNotifications';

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

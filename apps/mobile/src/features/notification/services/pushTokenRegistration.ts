import * as Device from 'expo-device';
import { Platform } from 'react-native';

import {
  getSessionVersion,
  hasStoredSession,
} from '@/features/auth/services/authStorage';
import { savePushToken } from '@/features/notification/services/pushTokenApi';
import { getNotificationSettings } from '@/features/settings/services/notificationSettingsApi';
import {
  getDevicePushToken,
  getExpoPushToken,
  type DevicePushToken,
} from '@/lib/pushNotifications';

let savedDeviceToken: unknown = null;
let registrationQueue: Promise<void> = Promise.resolve();

async function hasEnabledNotification() {
  try {
    return Object.values(await getNotificationSettings()).some(Boolean);
  } catch {
    // 설정을 모를 때 등록하지 않으면 알림을 켠 회원이 푸시를 못 받는다.
    return true;
  }
}

async function canRegisterPushToken() {
  if (Platform.OS === 'web') return false;
  if (!Device.isDevice) return false;
  if (__DEV__ && process.env.EXPO_PUBLIC_USE_MOCK_API === 'true') return false;
  if (!(await hasStoredSession())) return false;
  return hasEnabledNotification();
}

async function register(changedDeviceToken?: DevicePushToken) {
  // 토큰을 발급받을 때도 변경 이벤트가 와서 이미 저장한 토큰은 건너뛴다.
  if (changedDeviceToken && changedDeviceToken.data === savedDeviceToken) {
    return;
  }
  const sessionVersion = getSessionVersion();
  if (!(await canRegisterPushToken())) return;

  const deviceToken = changedDeviceToken ?? (await getDevicePushToken());
  if (!deviceToken) return;
  const pushToken = await getExpoPushToken(deviceToken);
  // 발급받는 사이 로그아웃했으면 저장하지 않는다.
  if (!pushToken || sessionVersion !== getSessionVersion()) return;

  await savePushToken(pushToken);
  savedDeviceToken = deviceToken.data;
}

export function registerPushToken(
  changedDeviceToken?: DevicePushToken,
): Promise<void> {
  registrationQueue = registrationQueue
    .then(() => register(changedDeviceToken))
    // 오류에 토큰이 담길 수 있어 로그나 Sentry로 보내지 않는다. 다음 등록 시점에 다시 시도한다.
    .catch(() => undefined);
  return registrationQueue;
}

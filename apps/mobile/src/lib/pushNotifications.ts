import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type DevicePushToken = Notifications.DevicePushToken;
export type NotificationPermission = Pick<
  Notifications.NotificationPermissionsStatus,
  'status' | 'granted' | 'canAskAgain'
>;

const DEFAULT_CHANNEL_ID = 'default';

export function getDevicePushToken(): Promise<DevicePushToken | null> {
  return Notifications.getDevicePushTokenAsync();
}

export async function getExpoPushToken(
  devicePushToken: DevicePushToken,
): Promise<string | null> {
  const projectId: unknown = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId !== 'string') return null;
  // 기기 토큰을 넘기지 않으면 새로 발급하면서 토큰 변경 이벤트가 다시 발생한다.
  const { data } = await Notifications.getExpoPushTokenAsync({
    projectId,
    devicePushToken,
  });
  return data;
}

export function addDevicePushTokenListener(
  listener: (devicePushToken: DevicePushToken) => void,
) {
  const subscription = Notifications.addPushTokenListener(listener);
  return () => subscription.remove();
}

export function getNotificationPermission(): Promise<NotificationPermission> {
  return Notifications.getPermissionsAsync();
}

async function createDefaultChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(DEFAULT_CHANNEL_ID, {
    name: '알림',
    // 앱 사용 중에도 배너가 뜨는 중요도다. 채널을 만든 뒤에는 코드로 올릴 수 없다.
    importance: Notifications.AndroidImportance.HIGH,
  });
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
  // Android 13부터는 채널이 있어야 권한 창이 뜬다.
  await createDefaultChannel();
  return Notifications.requestPermissionsAsync();
}

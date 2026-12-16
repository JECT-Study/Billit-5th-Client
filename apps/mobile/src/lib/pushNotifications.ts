import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';

export type DevicePushToken = Notifications.DevicePushToken;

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

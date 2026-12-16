import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type DevicePushToken = Notifications.DevicePushToken;
export type NotificationPermission = Pick<
  Notifications.NotificationPermissionsStatus,
  'status' | 'granted' | 'canAskAgain'
>;
export type PushResponse = { pushId: string; data: unknown };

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

function toPushResponse({
  notification,
}: Notifications.NotificationResponse): PushResponse {
  return {
    pushId: notification.request.identifier,
    data: notification.request.content.data,
  };
}

export function addPushResponseListener(
  listener: (response: PushResponse) => void,
) {
  const subscription = Notifications.addNotificationResponseReceivedListener(
    (response) => listener(toPushResponse(response)),
  );
  return () => subscription.remove();
}

// 앱이 꺼져 있을 때 누른 푸시는 리스너를 등록하기 전에 도착해 따로 꺼낸다.
export function takeLastPushResponse(): PushResponse | null {
  const response = Notifications.getLastNotificationResponse();
  if (!response) return null;
  Notifications.clearLastNotificationResponse();
  return toPushResponse(response);
}

export function setUpPushNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      // Android는 소리를 끄면 배너도 뜨지 않는다.
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
  // 푸시가 먼저 도착해 다른 중요도의 채널이 쓰이지 않도록 앱을 시작할 때 만든다.
  void createDefaultChannel().catch(() => undefined);
}

export function addPushReceivedListener(listener: () => void) {
  const subscription = Notifications.addNotificationReceivedListener(() =>
    listener(),
  );
  return () => subscription.remove();
}

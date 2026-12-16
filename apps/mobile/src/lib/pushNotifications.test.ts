import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import {
  getExpoPushToken,
  requestNotificationPermission,
  setUpPushNotifications,
  takeLastPushResponse,
} from './pushNotifications';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { extra: { eas: { projectId: 'project-1' } } } },
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 6 },
  clearLastNotificationResponse: jest.fn(),
  getExpoPushTokenAsync: jest.fn(),
  getLastNotificationResponse: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  setNotificationChannelAsync: jest.fn(),
  setNotificationHandler: jest.fn(),
}));

beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(Notifications.setNotificationChannelAsync)
    .mockResolvedValue(null);
});
afterEach(() => jest.restoreAllMocks());

it('프로젝트 ID와 받은 기기 토큰으로 Expo 토큰을 발급한다', async () => {
  const devicePushToken = { type: 'ios', data: 'device-1' } as const;
  jest
    .mocked(Notifications.getExpoPushTokenAsync)
    .mockResolvedValue({ type: 'expo', data: 'ExponentPushToken[1]' });

  await expect(getExpoPushToken(devicePushToken)).resolves.toBe(
    'ExponentPushToken[1]',
  );
  expect(Notifications.getExpoPushTokenAsync).toHaveBeenCalledWith({
    projectId: 'project-1',
    devicePushToken,
  });
});

it('Android는 채널을 만든 뒤 권한을 요청한다', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest
    .mocked(Notifications.requestPermissionsAsync)
    .mockImplementation(async () => {
      expect(Notifications.setNotificationChannelAsync).toHaveBeenCalledWith(
        'default',
        expect.objectContaining({ importance: 6 }),
      );
      return { status: 'granted' } as never;
    });
  await requestNotificationPermission();

  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

it('앱 사용 중에도 배너를 보여준다', async () => {
  setUpPushNotifications();
  const handler = jest.mocked(Notifications.setNotificationHandler).mock
    .calls[0]?.[0];

  await expect(handler?.handleNotification({} as never)).resolves.toMatchObject(
    { shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true },
  );
});

it('꺼진 앱을 연 푸시는 꺼낸 뒤 지운다', () => {
  jest.mocked(Notifications.getLastNotificationResponse).mockReturnValue({
    notification: {
      request: { identifier: 'push-1', content: { data: { type: 'A' } } },
    },
  } as never);

  expect(takeLastPushResponse()).toEqual({
    pushId: 'push-1',
    data: { type: 'A' },
  });
  expect(Notifications.clearLastNotificationResponse).toHaveBeenCalledTimes(1);
});

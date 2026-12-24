import { Platform } from 'react-native';

import type * as Registration from './pushTokenRegistration';
import {
  getSessionVersion,
  hasStoredSession,
} from '@/features/auth/services/authStorage';
import { savePushToken } from '@/features/notification/services/pushTokenApi';
import { getNotificationSettings } from '@/features/settings/services/notificationSettingsApi';
import { getDevicePushToken, getExpoPushToken } from '@/lib/pushNotifications';

jest.mock('expo-device', () => ({ __esModule: true, isDevice: true }));
jest.mock('@/features/auth/services/authStorage', () => ({
  getSessionVersion: jest.fn(),
  hasStoredSession: jest.fn(),
}));
jest.mock('@/features/notification/services/pushTokenApi', () => ({
  savePushToken: jest.fn(),
}));
jest.mock('@/features/settings/services/notificationSettingsApi', () => ({
  getNotificationSettings: jest.fn(),
}));
jest.mock('@/lib/pushNotifications', () => ({
  getDevicePushToken: jest.fn(),
  getExpoPushToken: jest.fn(),
}));

const deviceToken = { type: 'ios', data: 'device-1' } as const;
const allOff = {
  isSettlementPushEnabled: false,
  isReceivedPushEnabled: false,
  isExpensePushEnabled: false,
};
const initialMockApi = process.env.EXPO_PUBLIC_USE_MOCK_API;
let registerPushToken: typeof Registration.registerPushToken;
let device: typeof import('expo-device');

beforeEach(() => {
  jest.resetAllMocks();
  process.env.EXPO_PUBLIC_USE_MOCK_API = 'false';
  jest.replaceProperty(Platform, 'OS', 'ios');
  jest.mocked(getSessionVersion).mockReturnValue(0);
  jest.mocked(hasStoredSession).mockResolvedValue(true);
  jest
    .mocked(getNotificationSettings)
    .mockResolvedValue({ ...allOff, isExpensePushEnabled: true });
  jest.mocked(getDevicePushToken).mockResolvedValue(deviceToken);
  jest
    .mocked(getExpoPushToken)
    .mockImplementation(async ({ data }) => `ExponentPushToken[${data}]`);
  // 저장한 토큰 기록을 테스트마다 비운다.
  jest.isolateModules(() => {
    device = jest.requireMock('expo-device');
    ({ registerPushToken } = jest.requireActual<typeof Registration>(
      './pushTokenRegistration',
    ));
  });
});
afterEach(() => {
  jest.restoreAllMocks();
  process.env.EXPO_PUBLIC_USE_MOCK_API = initialMockApi;
});

it('로그인 상태면 Expo 토큰을 저장한다', async () => {
  await registerPushToken();

  expect(savePushToken).toHaveBeenCalledWith('ExponentPushToken[device-1]');
});

describe('등록하지 않는 조건', () => {
  afterEach(() => {
    expect(getDevicePushToken).not.toHaveBeenCalled();
    expect(savePushToken).not.toHaveBeenCalled();
  });

  it('웹', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await registerPushToken();
  });

  it.each(['ios', 'android'] as const)(
    '%s 시뮬레이터는 토큰을 발급하거나 등록하지 않는다',
    async (platform) => {
      jest.replaceProperty(Platform, 'OS', platform);
      jest.replaceProperty(device, 'isDevice', false);
      await registerPushToken();
      await registerPushToken(deviceToken);

      expect(getExpoPushToken).not.toHaveBeenCalled();
      expect(getNotificationSettings).not.toHaveBeenCalled();
    },
  );

  it('목 API 모드', async () => {
    process.env.EXPO_PUBLIC_USE_MOCK_API = 'true';
    await registerPushToken();
  });

  it('로그아웃 상태', async () => {
    jest.mocked(hasStoredSession).mockResolvedValue(false);
    await registerPushToken();
    expect(getNotificationSettings).not.toHaveBeenCalled();
  });

  it('알림 설정을 모두 끔', async () => {
    jest.mocked(getNotificationSettings).mockResolvedValue(allOff);
    await registerPushToken();
  });
});

it('알림 설정을 조회하지 못하면 등록한다', async () => {
  jest.mocked(getNotificationSettings).mockRejectedValue(new Error('실패'));
  await registerPushToken();

  expect(savePushToken).toHaveBeenCalledTimes(1);
});

it('다시 로그인하면 같은 토큰도 다시 저장한다', async () => {
  await registerPushToken();
  jest.mocked(getSessionVersion).mockReturnValue(1);
  await registerPushToken();

  expect(savePushToken).toHaveBeenCalledTimes(2);
});

it('토큰이 바뀌면 받은 기기 토큰으로 다시 발급해 저장한다', async () => {
  await registerPushToken();
  await registerPushToken({ type: 'ios', data: 'device-2' });

  expect(getDevicePushToken).toHaveBeenCalledTimes(1);
  expect(savePushToken).toHaveBeenLastCalledWith('ExponentPushToken[device-2]');
});

it('등록하면서 온 같은 토큰의 변경 이벤트는 건너뛴다', async () => {
  const first = registerPushToken();
  await Promise.all([first, registerPushToken(deviceToken)]);

  expect(savePushToken).toHaveBeenCalledTimes(1);
});

it('토큰을 발급받는 사이 로그아웃하면 저장하지 않는다', async () => {
  jest.mocked(getExpoPushToken).mockImplementation(async () => {
    jest.mocked(getSessionVersion).mockReturnValue(1);
    return 'ExponentPushToken[device-1]';
  });
  await registerPushToken();

  expect(savePushToken).not.toHaveBeenCalled();
});

it('실패해도 오류를 던지거나 남기지 않고 다음에 다시 시도한다', async () => {
  const logs = (['log', 'warn', 'error'] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation(() => {}),
  );
  jest.mocked(getDevicePushToken).mockRejectedValueOnce(new Error('권한 없음'));

  await expect(registerPushToken()).resolves.toBeUndefined();
  expect(savePushToken).not.toHaveBeenCalled();
  logs.forEach((log) => expect(log).not.toHaveBeenCalled());

  await registerPushToken();
  expect(savePushToken).toHaveBeenCalledTimes(1);
});

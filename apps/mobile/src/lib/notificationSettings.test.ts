import { Linking, Platform } from 'react-native';

import { openNotificationSettings } from './notificationSettings';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: { expoConfig: { android: { package: 'app.billit.mobile' } } },
}));

beforeEach(() => {
  jest.spyOn(Linking, 'openURL').mockResolvedValue(true);
  jest.spyOn(Linking, 'sendIntent').mockResolvedValue(undefined);
  jest.spyOn(Linking, 'openSettings').mockResolvedValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

it('iOS는 앱의 알림 설정 화면을 연다', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  await openNotificationSettings();

  expect(Linking.openURL).toHaveBeenCalledWith('app-settings:notifications');
  expect(Linking.openSettings).not.toHaveBeenCalled();
});

it('Android는 앱의 알림 설정 화면을 연다', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  await openNotificationSettings();

  expect(Linking.sendIntent).toHaveBeenCalledWith(
    'android.settings.APP_NOTIFICATION_SETTINGS',
    [
      {
        key: 'android.provider.extra.APP_PACKAGE',
        value: 'app.billit.mobile',
      },
    ],
  );
  expect(Linking.openSettings).not.toHaveBeenCalled();
});

it('알림 설정 화면을 열지 못하면 앱 설정을 연다', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  jest.mocked(Linking.sendIntent).mockRejectedValue(new Error('실패'));
  await openNotificationSettings();

  expect(Linking.openSettings).toHaveBeenCalledTimes(1);
});

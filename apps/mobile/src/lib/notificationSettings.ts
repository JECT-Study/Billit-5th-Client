import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

async function openAppNotificationSettings() {
  if (Platform.OS === 'ios') {
    await Linking.openURL('app-settings:notifications');
    return;
  }
  const packageName = Constants.expoConfig?.android?.package;
  if (!packageName) throw new Error('Android 패키지 이름이 없다.');
  await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
    { key: 'android.provider.extra.APP_PACKAGE', value: packageName },
  ]);
}

export async function openNotificationSettings() {
  try {
    await openAppNotificationSettings();
  } catch {
    // Android 7처럼 앱별 알림 화면이 없으면 앱 설정을 연다.
    await Linking.openSettings().catch(() => undefined);
  }
}

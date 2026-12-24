import Constants from 'expo-constants';
import { Platform } from 'react-native';

const MAX_APP_VERSION_LENGTH = 20;

export type ClientPlatform = 'IOS' | 'ANDROID';

export type ClientInfo = {
  platform: ClientPlatform;
  appVersion: string;
};

function getClientPlatform(): ClientPlatform {
  if (Platform.OS === 'ios') {
    return 'IOS';
  }
  if (Platform.OS === 'android') {
    return 'ANDROID';
  }
  throw new Error('iOS와 Android에서만 진행할 수 있어요.');
}

function getAppVersion() {
  const appVersion = Constants.expoConfig?.version;
  if (!appVersion || appVersion.length > MAX_APP_VERSION_LENGTH) {
    throw new Error('앱 버전을 확인할 수 없어요.');
  }
  return appVersion;
}

export function getClientInfo(): ClientInfo {
  return { platform: getClientPlatform(), appVersion: getAppVersion() };
}

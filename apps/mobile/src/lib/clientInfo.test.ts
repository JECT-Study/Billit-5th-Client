import { Platform } from 'react-native';

import { getClientInfo } from '@/lib/clientInfo';

const mockExpoConfig: { current: { version: string } | null } = {
  current: null,
};

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockExpoConfig.current;
    },
  },
}));

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', { configurable: true, get: () => os });
}

beforeEach(() => {
  setPlatform('ios');
  mockExpoConfig.current = { version: '1.0.0' };
});

it('ios와 android를 IOS와 ANDROID로 바꾼다', () => {
  expect(getClientInfo()).toEqual({ platform: 'IOS', appVersion: '1.0.0' });

  setPlatform('android');
  expect(getClientInfo().platform).toBe('ANDROID');
});

it('web이면 에러를 던진다', () => {
  setPlatform('web');

  expect(() => getClientInfo()).toThrow(
    'iOS와 Android에서만 진행할 수 있어요.',
  );
});

it('앱 버전이 없거나 20자를 넘으면 에러를 던진다', () => {
  mockExpoConfig.current = { version: '1'.repeat(20) };
  expect(getClientInfo().appVersion).toBe('1'.repeat(20));

  mockExpoConfig.current = { version: '1'.repeat(21) };
  expect(() => getClientInfo()).toThrow('앱 버전을 확인할 수 없어요.');

  mockExpoConfig.current = null;
  expect(() => getClientInfo()).toThrow('앱 버전을 확인할 수 없어요.');
});

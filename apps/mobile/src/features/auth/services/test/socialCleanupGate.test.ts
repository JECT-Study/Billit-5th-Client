import * as AppleAuthentication from 'expo-apple-authentication';
import * as SecureStore from 'expo-secure-store';

import {
  clearRecentLoginProvider,
  saveRecentLoginProvider,
} from '@/features/auth/services/recentLoginStorage';
import {
  SocialCleanupPendingError,
  startPostWithdrawalCleanup,
  waitForSocialCleanup,
} from '@/features/auth/services/socialCleanupGate';
import { requestSocialCredential } from '@/features/auth/services/socialSignIn';

jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {},
}));
jest.mock('@react-native-kakao/core', () => ({
  initializeKakaoSDK: jest.fn(),
}));
jest.mock('@react-native-kakao/user', () => ({
  login: jest.fn(),
  logout: jest.fn(),
}));
jest.mock('expo-apple-authentication', () => ({
  signInAsync: jest.fn(),
}));
jest.mock('expo-secure-store');

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

beforeEach(() => jest.clearAllMocks());

it('이전 정리가 끝난 뒤에 SDK 로그인을 시작한다', async () => {
  const cleanup = deferred();
  jest.mocked(AppleAuthentication.signInAsync).mockResolvedValue({
    user: 'apple-user',
    identityToken: 'token',
    authorizationCode: 'code',
    fullName: null,
  } as AppleAuthentication.AppleAuthenticationCredential);
  startPostWithdrawalCleanup([() => cleanup.promise]);

  const credential = requestSocialCredential('APPLE');
  await Promise.resolve();
  expect(AppleAuthentication.signInAsync).not.toHaveBeenCalled();

  cleanup.resolve();
  await credential;
  expect(AppleAuthentication.signInAsync).toHaveBeenCalledTimes(1);
});

it('정리가 5초를 넘기면 로그인을 진행하지 않는다', async () => {
  jest.useFakeTimers();
  const cleanup = deferred();
  startPostWithdrawalCleanup([() => cleanup.promise]);

  const credential = requestSocialCredential('APPLE');
  const credentialResult = expect(credential).rejects.toBeInstanceOf(
    SocialCleanupPendingError,
  );
  await jest.advanceTimersByTimeAsync(5000);
  await credentialResult;
  expect(AppleAuthentication.signInAsync).not.toHaveBeenCalled();

  cleanup.resolve();
  await waitForSocialCleanup();
  jest.useRealTimers();
});

it('정리가 끝나지 않아도 10초 후 새 로그인을 허용한다', async () => {
  jest.useFakeTimers();
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const cleanup = deferred();
  jest.mocked(AppleAuthentication.signInAsync).mockResolvedValue({
    user: 'apple-user',
    identityToken: 'token',
    authorizationCode: 'code',
    fullName: null,
  } as AppleAuthentication.AppleAuthenticationCredential);
  startPostWithdrawalCleanup([() => cleanup.promise]);
  await jest.advanceTimersByTimeAsync(10000);

  await expect(requestSocialCredential('APPLE')).resolves.toMatchObject({
    provider: 'APPLE',
  });
  expect(warn).toHaveBeenCalled();
  cleanup.resolve();
  warn.mockRestore();
  jest.useRealTimers();
});

it('늦은 삭제가 새 최근 로그인 값을 지우면 마지막 값으로 복구한다', async () => {
  let value: string | null = 'KAKAO';
  const deletion = deferred();
  jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async () => {
    await deletion.promise;
    value = null;
  });
  jest.mocked(SecureStore.setItemAsync).mockImplementation(async (_, next) => {
    value = next;
  });
  const clear = clearRecentLoginProvider();
  await saveRecentLoginProvider('APPLE');
  deletion.resolve();
  await clear;
  expect(value).toBe('APPLE');
});

it('복구 도중 새 탈퇴가 발생해도 이전 로그인 값을 되살리지 않는다', async () => {
  let value: string | null = 'KAKAO';
  const firstDelete = deferred();
  const restore = deferred();
  const restoreStarted = deferred();
  let deletes = 0;
  let writes = 0;
  jest.mocked(SecureStore.deleteItemAsync).mockImplementation(async () => {
    deletes += 1;
    if (deletes === 1) await firstDelete.promise;
    value = null;
  });
  jest.mocked(SecureStore.setItemAsync).mockImplementation(async (_, next) => {
    writes += 1;
    if (writes === 2) {
      restoreStarted.resolve();
      await restore.promise;
    }
    value = next;
  });
  const firstClear = clearRecentLoginProvider();
  await saveRecentLoginProvider('APPLE');
  firstDelete.resolve();
  await restoreStarted.promise;
  const secondClear = clearRecentLoginProvider();
  await secondClear;
  restore.resolve();
  await firstClear;
  expect(value).toBeNull();
});

it('애플 로그인은 이름을 요청하지 않고 서버로 보내지도 않는다', async () => {
  jest.mocked(AppleAuthentication.signInAsync).mockResolvedValue({
    user: 'apple-user',
    identityToken: 'token',
    authorizationCode: 'code',
    fullName: { givenName: '길동', familyName: '홍' },
  } as AppleAuthentication.AppleAuthenticationCredential);

  await expect(requestSocialCredential('APPLE')).resolves.toEqual({
    provider: 'APPLE',
    idToken: 'token',
    authorizationCode: 'code',
  });
  expect(AppleAuthentication.signInAsync).toHaveBeenCalledWith({
    requestedScopes: [],
  });
});

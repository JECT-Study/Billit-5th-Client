import type * as SecureStoreModule from 'expo-secure-store';

import type * as HandledPushStorage from './handledPushStorage';

const saved = new Map<string, string>();

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));

// 앱을 다시 켠 것처럼 메모리에 남은 기록을 비운다.
function restartApp() {
  jest.resetModules();
  const SecureStore =
    jest.requireMock<typeof SecureStoreModule>('expo-secure-store');
  jest
    .mocked(SecureStore.getItemAsync)
    .mockImplementation(async (key) => saved.get(key) ?? null);
  jest
    .mocked(SecureStore.setItemAsync)
    .mockImplementation(async (key, value) => void saved.set(key, value));
  return {
    SecureStore,
    ...jest.requireActual<typeof HandledPushStorage>('./handledPushStorage'),
  };
}

beforeEach(() => saved.clear());

it('같은 푸시는 동시에 와도 한 번만 처리한다', async () => {
  const { claimPush } = restartApp();
  await expect(
    Promise.all([claimPush('push-1'), claimPush('push-1')]),
  ).resolves.toEqual([true, false]);
  await expect(claimPush('push-2')).resolves.toBe(true);
});

it('앱을 다시 켜도 처리한 푸시는 다시 처리하지 않는다', async () => {
  await restartApp().claimPush('push-1');

  const { claimPush } = restartApp();
  await expect(claimPush('push-1')).resolves.toBe(false);
  await expect(claimPush('push-2')).resolves.toBe(true);
});

it('저장소를 쓰지 못해도 푸시를 처리한다', async () => {
  const { SecureStore, claimPush } = restartApp();
  jest.mocked(SecureStore.getItemAsync).mockRejectedValue(new Error('실패'));
  jest.mocked(SecureStore.setItemAsync).mockRejectedValue(new Error('실패'));

  await expect(claimPush('push-1')).resolves.toBe(true);
});

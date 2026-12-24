import { useFocusEffect } from 'expo-router';
import { useState } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useNotificationTurnedOff } from './useNotificationTurnedOff';
import { isNotificationTurnedOff } from '@/features/notification/services/notificationPermission';
import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useCallback: (callback: unknown) => callback,
  useRef: (initialValue: unknown) => ({ current: initialValue }),
  useState: jest.fn(),
}));
jest.mock('expo-router', () => ({ useFocusEffect: jest.fn() }));
jest.mock('@/features/notification/services/notificationPermission', () => ({
  isNotificationTurnedOff: jest.fn(),
}));
jest.mock('@/features/notification/services/pushTokenRegistration', () => ({
  registerPushToken: jest.fn(),
}));

const setIsTurnedOff = jest.fn();
const removeSubscription = jest.fn();
let changeAppState: (status: AppStateStatus) => void;
let focus: () => undefined | void | (() => void);

async function flush() {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

beforeEach(() => {
  jest.resetAllMocks();
  jest
    .mocked(useState)
    .mockImplementation((() => [false, setIsTurnedOff]) as never);
  jest.mocked(useFocusEffect).mockImplementation((effect) => {
    focus = effect;
  });
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_type, listener) => {
      changeAppState = listener as typeof changeAppState;
      return { remove: removeSubscription } as never;
    });
  useNotificationTurnedOff();
});

it('OS 설정에서 켜고 돌아오면 숨기고 토큰을 다시 등록한다', async () => {
  jest.mocked(isNotificationTurnedOff).mockResolvedValue(true);
  focus();
  await flush();
  expect(setIsTurnedOff).toHaveBeenLastCalledWith(true);
  expect(registerPushToken).not.toHaveBeenCalled();

  jest.mocked(isNotificationTurnedOff).mockResolvedValue(false);
  changeAppState('background');
  changeAppState('active');
  await flush();
  expect(setIsTurnedOff).toHaveBeenLastCalledWith(false);
  expect(registerPushToken).toHaveBeenCalledTimes(1);
});

it('원래 켜져 있으면 토큰을 다시 등록하지 않는다', async () => {
  jest.mocked(isNotificationTurnedOff).mockResolvedValue(false);
  focus();
  await flush();

  expect(setIsTurnedOff).toHaveBeenLastCalledWith(false);
  expect(registerPushToken).not.toHaveBeenCalled();
});

it('다른 탭에 갔다가 돌아오면 다시 확인한다', async () => {
  jest.mocked(isNotificationTurnedOff).mockResolvedValue(true);
  const blur = focus();
  await flush();
  blur?.();
  expect(removeSubscription).toHaveBeenCalledTimes(1);
  focus();
  await flush();

  expect(isNotificationTurnedOff).toHaveBeenCalledTimes(2);
});

it('늦게 끝난 앞 확인은 최신 결과를 덮지 않는다', async () => {
  let finishFirst = (_isOff: boolean) => {};
  jest
    .mocked(isNotificationTurnedOff)
    .mockReturnValueOnce(new Promise((resolve) => (finishFirst = resolve)))
    .mockResolvedValueOnce(false);
  focus();
  changeAppState('active');
  await flush();
  finishFirst(true);
  await flush();

  expect(setIsTurnedOff.mock.calls).toEqual([[false]]);
});

it('확인에 실패하면 상태를 바꾸지 않는다', async () => {
  jest.mocked(isNotificationTurnedOff).mockRejectedValue(new Error('실패'));
  focus();
  await flush();

  expect(setIsTurnedOff).not.toHaveBeenCalled();
});

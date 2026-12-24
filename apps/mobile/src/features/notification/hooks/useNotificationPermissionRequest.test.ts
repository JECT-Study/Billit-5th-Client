import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { useNotificationPermissionRequest } from './useNotificationPermissionRequest';
import { requestNotificationPermissionIfNeeded } from '@/features/notification/services/notificationPermission';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
}));
jest.mock('@/features/notification/services/notificationPermission', () => ({
  requestNotificationPermissionIfNeeded: jest.fn(),
}));

let changeAppState: (status: AppStateStatus) => void;

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(useEffect).mockImplementation((effect) => void effect());
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_type, listener) => {
      changeAppState = listener as typeof changeAppState;
      return { remove: jest.fn() } as never;
    });
});

it('앱이 준비되면 한 번 확인한다', () => {
  useNotificationPermissionRequest(false);
  expect(requestNotificationPermissionIfNeeded).not.toHaveBeenCalled();
  useNotificationPermissionRequest(true);
  expect(requestNotificationPermissionIfNeeded).toHaveBeenCalledTimes(1);
});

it('백그라운드에서 돌아올 때만 다시 확인한다', () => {
  useNotificationPermissionRequest(true);

  // 알림 센터를 내렸다 올린 경우
  changeAppState('inactive');
  changeAppState('active');
  expect(requestNotificationPermissionIfNeeded).toHaveBeenCalledTimes(1);

  changeAppState('inactive');
  changeAppState('background');
  changeAppState('active');
  expect(requestNotificationPermissionIfNeeded).toHaveBeenCalledTimes(2);
});

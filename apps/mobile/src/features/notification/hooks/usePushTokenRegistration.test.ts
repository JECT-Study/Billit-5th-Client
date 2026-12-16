import { useEffect } from 'react';

import { usePushTokenRegistration } from './usePushTokenRegistration';
import { notifySignedIn } from '@/features/auth/services/sessionEvents';
import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';
import { addDevicePushTokenListener } from '@/lib/pushNotifications';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
}));
jest.mock('@/features/notification/services/pushTokenRegistration', () => ({
  registerPushToken: jest.fn(),
}));
jest.mock('@/lib/pushNotifications', () => ({
  addDevicePushTokenListener: jest.fn(),
}));

it('앱 시작, 로그인 완료, 토큰 변경 때 등록하고 정리하면 멈춘다', () => {
  const removeTokenListener = jest.fn();
  jest.mocked(addDevicePushTokenListener).mockReturnValue(removeTokenListener);
  const cleanUps: ReturnType<Parameters<typeof useEffect>[0]>[] = [];
  jest.mocked(useEffect).mockImplementation((effect) => {
    cleanUps.push(effect());
  });

  usePushTokenRegistration();
  expect(registerPushToken).toHaveBeenCalledTimes(1);

  notifySignedIn();
  expect(registerPushToken).toHaveBeenCalledTimes(2);

  const deviceToken = { type: 'ios', data: 'device-2' } as const;
  jest.mocked(addDevicePushTokenListener).mock.calls[0]?.[0](deviceToken);
  expect(registerPushToken).toHaveBeenLastCalledWith(deviceToken);

  cleanUps.forEach((cleanUp) => cleanUp?.());
  notifySignedIn();
  expect(registerPushToken).toHaveBeenCalledTimes(3);
  expect(removeTokenListener).toHaveBeenCalledTimes(1);
});

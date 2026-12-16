import { QueryClient, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useRefreshOnPushReceived } from './useRefreshOnPushReceived';
import { notificationKeys } from '@/features/notification/notificationKeys';
import { addPushReceivedListener } from '@/lib/pushNotifications';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
}));
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: jest.fn(),
}));
jest.mock('@/lib/pushNotifications', () => ({
  addPushReceivedListener: jest.fn(),
}));

let queryClient: QueryClient;
let receivePush: () => void;

function isInvalidated() {
  return [notificationKeys.list(), notificationKeys.unreadCount()].map(
    (queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient();
  queryClient.setQueryData(notificationKeys.list(), { pages: [] });
  queryClient.setQueryData(notificationKeys.unreadCount(), 1);
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
  jest.mocked(useEffect).mockImplementation((effect) => void effect());
  jest.mocked(addPushReceivedListener).mockImplementation((listener) => {
    receivePush = listener;
    return jest.fn();
  });
  useRefreshOnPushReceived();
});
afterEach(() => queryClient.clear());

it('앱 사용 중 푸시가 오면 목록과 안 읽은 개수를 새로 받는다', () => {
  expect(isInvalidated()).toEqual([false, false]);
  receivePush();
  expect(isInvalidated()).toEqual([true, true]);
});

it('읽음 요청이 진행 중이면 그 요청이 끝날 때 받도록 건너뛴다', () => {
  jest.spyOn(queryClient, 'isMutating').mockReturnValue(1);
  receivePush();
  expect(isInvalidated()).toEqual([false, false]);
});

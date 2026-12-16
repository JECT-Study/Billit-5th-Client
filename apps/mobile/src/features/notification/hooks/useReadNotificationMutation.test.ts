import {
  MutationObserver,
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { useReadNotificationMutation } from './useReadNotificationMutation';
import type { NotificationListData } from '@/features/notification/notificationCache';
import { notificationKeys } from '@/features/notification/notificationKeys';
import type { Notification } from '@/features/notification/notificationSchema';
import { readNotification } from '@/features/notification/services/notificationApi';

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/notification/services/notificationApi', () => ({
  readNotification: jest.fn(),
}));

const page = { page: 0, size: 2, totalElements: 3, hasNext: true };
let queryClient: QueryClient;
let settled: Promise<unknown>[];

function createNotification(notificationId: string, isRead: boolean) {
  return { notificationId, isRead } as Notification;
}

function createApiError(status: number) {
  const config = {} as InternalAxiosRequestConfig;
  return new AxiosError('실패', undefined, config, undefined, {
    status,
    statusText: '',
    data: {},
    headers: {},
    config,
  });
}

function getReadStates() {
  const list = queryClient.getQueryData<NotificationListData>(
    notificationKeys.list(),
  );
  return list?.pages.flatMap((item) =>
    item.data.map(({ notificationId, isRead }) => [notificationId, isRead]),
  );
}

function getUnreadCount() {
  return queryClient.getQueryData(notificationKeys.unreadCount());
}

function isInvalidated() {
  return [notificationKeys.list(), notificationKeys.unreadCount()].every(
    (queryKey) => queryClient.getQueryState(queryKey)?.isInvalidated,
  );
}

beforeEach(() => {
  jest.resetAllMocks();
  settled = [];
  queryClient = new QueryClient();
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
  jest.mocked(useMutation).mockImplementation((options) => {
    return {
      mutate: (variables: never) => {
        const observer = new MutationObserver(queryClient, options as never);
        settled.push(observer.mutate(variables).catch(() => undefined));
      },
    } as never;
  });
  queryClient.setQueryData<NotificationListData>(notificationKeys.list(), {
    pages: [
      {
        data: [createNotification('3', false), createNotification('2', true)],
        page,
      },
      // 새 알림에 밀려 두 번째 페이지에 다시 온 알림
      {
        data: [createNotification('3', false), createNotification('1', false)],
        page,
      },
    ],
    pageParams: [0, 1],
  });
  queryClient.setQueryData(notificationKeys.unreadCount(), 2);
});
afterEach(() => queryClient.clear());

async function waitUntilApplied() {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

it('응답을 기다리지 않고 모든 페이지와 개수에 읽음을 반영한다', async () => {
  let finish = () => {};
  jest
    .mocked(readNotification)
    .mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  useReadNotificationMutation().read(createNotification('3', false));
  await waitUntilApplied();

  expect(getReadStates()).toEqual([
    ['3', true],
    ['2', true],
    ['3', true],
    ['1', false],
  ]);
  expect(getUnreadCount()).toBe(1);
  expect(isInvalidated()).toBe(false);

  finish();
  await Promise.all(settled);
  expect(isInvalidated()).toBe(true);
});

it('실패하면 그 알림만 되돌리고 새로 받는다', async () => {
  let fail = (_error: unknown) => {};
  jest
    .mocked(readNotification)
    .mockImplementation((notificationId) =>
      notificationId === '3'
        ? new Promise((_, reject) => (fail = reject))
        : Promise.resolve(),
    );
  const { read } = useReadNotificationMutation();
  read(createNotification('3', false));
  read(createNotification('1', false));
  await waitUntilApplied();
  expect(getUnreadCount()).toBe(0);
  expect(isInvalidated()).toBe(false);

  fail(createApiError(500));
  await Promise.all(settled);
  expect(getReadStates()).toEqual([
    ['3', false],
    ['2', true],
    ['3', false],
    ['1', true],
  ]);
  expect(getUnreadCount()).toBe(1);
  expect(isInvalidated()).toBe(true);
});

it('이미 읽은 알림은 요청하지 않고 개수도 줄이지 않는다', async () => {
  useReadNotificationMutation().read(createNotification('2', true));
  await waitUntilApplied();

  expect(readNotification).not.toHaveBeenCalled();
  expect(getUnreadCount()).toBe(2);
});

it('404면 되돌리지 않고 목록과 개수를 새로 받는다', async () => {
  jest.mocked(readNotification).mockRejectedValue(createApiError(404));
  useReadNotificationMutation().read(createNotification('3', false));
  await waitUntilApplied();
  await Promise.all(settled);

  expect(getUnreadCount()).toBe(1);
  expect(isInvalidated()).toBe(true);
});

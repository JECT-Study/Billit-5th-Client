import {
  MutationObserver,
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useReadAllNotificationsMutation } from './useReadAllNotificationsMutation';
import type { NotificationListData } from '@/features/notification/notificationCache';
import { notificationKeys } from '@/features/notification/notificationKeys';
import type { Notification } from '@/features/notification/notificationSchema';
import { readAllNotifications } from '@/features/notification/services/notificationApi';

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/notification/services/notificationApi', () => ({
  readAllNotifications: jest.fn(),
}));

const page = { page: 0, size: 1, totalElements: 2, hasNext: true };
const list: NotificationListData = {
  pages: [
    { data: [{ notificationId: '2', isRead: false } as Notification], page },
    { data: [{ notificationId: '1', isRead: true } as Notification], page },
  ],
  pageParams: [0, 1],
};
let queryClient: QueryClient;
let settled: Promise<unknown>[];

function getList() {
  return queryClient.getQueryData<NotificationListData>(
    notificationKeys.list(),
  );
}

function getUnreadCount() {
  return queryClient.getQueryData(notificationKeys.unreadCount());
}

beforeEach(() => {
  jest.resetAllMocks();
  settled = [];
  queryClient = new QueryClient();
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
  jest.mocked(useMutation).mockImplementation((options) => {
    return {
      isPending: false,
      mutate: () => {
        const observer = new MutationObserver(queryClient, options as never);
        settled.push(observer.mutate().catch(() => undefined));
      },
    } as never;
  });
  queryClient.setQueryData(notificationKeys.list(), list);
  queryClient.setQueryData(notificationKeys.unreadCount(), 1);
});
afterEach(() => queryClient.clear());

async function waitUntilApplied() {
  await new Promise<void>((resolve) => setImmediate(() => resolve()));
}

it('응답을 기다리지 않고 모든 페이지를 읽음으로, 개수를 0으로 바꾼다', async () => {
  let finish = () => {};
  jest
    .mocked(readAllNotifications)
    .mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
  useReadAllNotificationsMutation().readAll();
  await waitUntilApplied();

  expect(
    getList()?.pages.every((item) => item.data.every(({ isRead }) => isRead)),
  ).toBe(true);
  expect(getUnreadCount()).toBe(0);

  finish();
  await Promise.all(settled);
  expect(
    queryClient.getQueryState(notificationKeys.list())?.isInvalidated,
  ).toBe(true);
});

it('실패하면 목록과 개수를 되돌린다', async () => {
  jest.mocked(readAllNotifications).mockRejectedValue(new Error('실패'));
  useReadAllNotificationsMutation().readAll();
  await waitUntilApplied();
  await Promise.all(settled);

  expect(getList()).toEqual(list);
  expect(getUnreadCount()).toBe(1);
});

it('안 읽은 알림이 없으면 요청하지 않는다', () => {
  queryClient.setQueryData(notificationKeys.unreadCount(), 0);
  useReadAllNotificationsMutation().readAll();

  expect(readAllNotifications).not.toHaveBeenCalled();
});

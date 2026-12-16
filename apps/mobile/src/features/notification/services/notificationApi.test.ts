import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import {
  getNotifications,
  getUnreadNotificationCount,
  readAllNotifications,
  readNotification,
} from './notificationApi';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn(), setToken: jest.fn() },
}));
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() =>
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token'),
);

const base = `${apiBaseUrl}/api/v1/me/notifications`;

it('페이지와 크기를 보내 알림 목록을 조회한다', async () => {
  const response = {
    data: [],
    page: { page: 1, size: 20, totalElements: 20, hasNext: false },
  };
  server.use(
    http.get(base, ({ request }) => {
      const params = new URL(request.url).searchParams;
      expect(params.get('page')).toBe('1');
      expect(params.get('size')).toBe('20');
      return HttpResponse.json(response);
    }),
  );
  await expect(getNotifications({ page: 1 })).resolves.toEqual(response);
});

it('안 읽은 알림 개수를 조회한다', async () => {
  server.use(
    http.get(`${base}/unread-count`, () =>
      HttpResponse.json({ data: { unreadCount: 3 } }),
    ),
  );
  await expect(getUnreadNotificationCount()).resolves.toBe(3);
});

it('알림 하나를 읽음으로 바꾼다', async () => {
  server.use(
    http.post(
      `${base}/501/read`,
      () => new HttpResponse(null, { status: 204 }),
    ),
  );
  await expect(readNotification('501')).resolves.toBeUndefined();
});

it('알림을 모두 읽음으로 바꾼다', async () => {
  server.use(
    http.post(`${base}/read`, () => new HttpResponse(null, { status: 204 })),
  );
  await expect(readAllNotifications()).resolves.toBeUndefined();
});

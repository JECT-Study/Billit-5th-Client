import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import {
  getNotificationSettings,
  updateNotificationSettings,
} from './notificationSettingsApi';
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

const url = `${apiBaseUrl}/api/v1/me/notification-settings`;
const settings = {
  isSettlementPushEnabled: true,
  isReceivedPushEnabled: false,
  isExpensePushEnabled: true,
};

it('알림 설정을 조회한다', async () => {
  server.use(http.get(url, () => HttpResponse.json({ data: settings })));
  await expect(getNotificationSettings()).resolves.toEqual(settings);
});

it('바뀐 필드만 보내고 전체 설정을 돌려받는다', async () => {
  let body: unknown;
  server.use(
    http.patch(url, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ data: settings });
    }),
  );
  await expect(
    updateNotificationSettings({ isReceivedPushEnabled: false }),
  ).resolves.toEqual(settings);
  expect(body).toEqual({ isReceivedPushEnabled: false });
});

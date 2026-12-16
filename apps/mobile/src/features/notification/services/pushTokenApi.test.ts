import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import { savePushToken } from './pushTokenApi';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn(), setToken: jest.fn() },
}));
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it('푸시 토큰을 저장한다', async () => {
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token');
  let body: unknown;
  server.use(
    http.put(`${apiBaseUrl}/api/v1/me/push-token`, async ({ request }) => {
      body = await request.json();
      return new HttpResponse(null, { status: 204 });
    }),
  );

  await expect(
    savePushToken('ExponentPushToken[test]'),
  ).resolves.toBeUndefined();
  expect(body).toEqual({ pushToken: 'ExponentPushToken[test]' });
});

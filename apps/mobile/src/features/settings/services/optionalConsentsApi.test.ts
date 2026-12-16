import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import {
  getOptionalConsents,
  updateOptionalConsents,
} from './optionalConsentsApi';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn(), setToken: jest.fn() },
}));
jest.mock('@/lib/clientInfo', () => ({
  getClientInfo: () => ({ platform: 'IOS', appVersion: '1.0.0' }),
}));
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() =>
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token'),
);

const url = `${apiBaseUrl}/api/v1/me/optional-consents`;
const consents = {
  isOverseasTransferAgreed: true,
  isUsageAnalyticsAgreed: false,
  isErrorAnalyticsAgreed: false,
};

it('선택 동의를 조회한다', async () => {
  server.use(http.get(url, () => HttpResponse.json({ data: consents })));
  await expect(getOptionalConsents()).resolves.toEqual(consents);
});

it('응답에 빠진 항목이 있으면 동의로 보지 않고 실패한다', async () => {
  server.use(
    http.get(url, () =>
      HttpResponse.json({ data: { isUsageAnalyticsAgreed: true } }),
    ),
  );
  await expect(getOptionalConsents()).rejects.toThrow();
});

it('바꿀 항목과 플랫폼, 앱 버전만 보낸다', async () => {
  let body: unknown;
  server.use(
    http.patch(url, async ({ request }) => {
      body = await request.json();
      return HttpResponse.json({ data: consents });
    }),
  );
  await expect(
    updateOptionalConsents({ isUsageAnalyticsAgreed: false }),
  ).resolves.toEqual(consents);
  expect(body).toEqual({
    isUsageAnalyticsAgreed: false,
    platform: 'IOS',
    appVersion: '1.0.0',
  });
});

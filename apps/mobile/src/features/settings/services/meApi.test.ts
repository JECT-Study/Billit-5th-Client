import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import { getMe } from '@/features/settings/services/meApi';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: {
    getToken: jest.fn(),
    setToken: jest.fn(),
  },
}));

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

beforeEach(() => {
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token');
});

describe('getMe', () => {
  it('GET /api/v1/me 응답의 data를 돌려준다', async () => {
    const me = {
      memberId: 'member-1',
      nickname: '민지',
      profileImageUrl: null,
      socialProvider: 'GOOGLE',
    };
    server.use(
      http.get(`${apiBaseUrl}/api/v1/me`, () =>
        HttpResponse.json({ data: me }),
      ),
    );

    await expect(getMe()).resolves.toEqual(me);
  });
});

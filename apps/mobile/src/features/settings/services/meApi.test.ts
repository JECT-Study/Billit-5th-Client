import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import { changeProfileImage, getMe } from '@/features/settings/services/meApi';
import { apiBaseUrl, apiClient } from '@/lib/api';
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

describe('changeProfileImage', () => {
  const image = {
    uri: 'file:///profile.jpg',
    mimeType: 'image/jpeg',
    fileName: 'profile.jpg',
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('image 파트를 담아 PUT /api/v1/me/profile-image로 보내고 새 URL을 돌려준다', async () => {
    const put = jest.spyOn(apiClient, 'put').mockResolvedValue({
      data: { data: { profileImageUrl: 'https://cdn.example/profile.jpg' } },
    });

    await expect(changeProfileImage(image)).resolves.toEqual({
      profileImageUrl: 'https://cdn.example/profile.jpg',
    });
    expect(put).toHaveBeenCalledWith(
      '/api/v1/me/profile-image',
      expect.any(FormData),
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  });

  it('응답 형식이 다르면 실패한다', async () => {
    jest.spyOn(apiClient, 'put').mockResolvedValue({ data: { data: {} } });

    await expect(changeProfileImage(image)).rejects.toThrow();
  });
});

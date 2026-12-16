import { useMutation } from '@tanstack/react-query';

import { useCompleteRegistrationMutation } from '@/features/auth/hooks/useCompleteRegistrationMutation';
import { saveAuthTokens } from '@/features/auth/services/authStorage';
import { getRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { notifySignedIn } from '@/features/auth/services/sessionEvents';

jest.mock('@tanstack/react-query', () => ({ useMutation: jest.fn() }));
jest.mock('@/lib/analytics', () => ({ trackEvent: jest.fn() }));
jest.mock('@/features/auth/services/authApi', () => ({
  completeRegistration: jest.fn(),
}));
jest.mock('@/features/auth/services/authStorage', () => ({
  saveAuthTokens: jest.fn(),
}));
jest.mock('@/features/auth/services/clearRegistrationSession', () => ({
  clearRegistrationSession: jest.fn(),
}));
jest.mock('@/features/auth/services/recentLoginStorage', () => ({
  getRecentLoginProvider: jest.fn(),
}));
jest.mock('@/features/auth/services/sessionEvents', () => ({
  notifySignedIn: jest.fn(),
}));

it('가입이 끝나면 토큰을 저장한 뒤 로그인을 알린다', async () => {
  jest.mocked(getRecentLoginProvider).mockResolvedValue(null);
  jest.mocked(saveAuthTokens).mockImplementation(async () => {
    expect(notifySignedIn).not.toHaveBeenCalled();
  });
  useCompleteRegistrationMutation();
  const options = jest.mocked(useMutation).mock.calls[0]?.[0];
  const tokens = { accessToken: 'access', refreshToken: 'refresh' };

  await options?.onSuccess?.(
    tokens as never,
    undefined as never,
    undefined,
    undefined as never,
  );

  expect(saveAuthTokens).toHaveBeenCalledWith(tokens);
  expect(notifySignedIn).toHaveBeenCalledTimes(1);
});

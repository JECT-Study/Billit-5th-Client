import { useMutation } from '@tanstack/react-query';

import { useCompleteRegistrationMutation } from '@/features/auth/hooks/useCompleteRegistrationMutation';
import { saveAuthTokens } from '@/features/auth/services/authStorage';
import { getRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { notifySignedIn } from '@/features/auth/services/sessionEvents';
import { syncTelemetryConsents } from '@/features/settings/services/telemetryConsent';
import { trackEvent } from '@/lib/analytics';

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

jest.mock('@/features/settings/services/telemetryConsent', () => ({
  syncTelemetryConsents: jest.fn(),
}));

const tokens = { accessToken: 'access', refreshToken: 'refresh' };

async function completeSignUp() {
  const options = jest.mocked(useMutation).mock.lastCall?.[0];
  await options?.onSuccess?.(
    tokens as never,
    undefined as never,
    undefined,
    undefined as never,
  );
}

function flush() {
  return new Promise<void>((resolve) => setImmediate(resolve));
}

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(getRecentLoginProvider).mockResolvedValue('KAKAO');
  jest.mocked(syncTelemetryConsents).mockResolvedValue(true);
  useCompleteRegistrationMutation();
});

it('가입이 끝나면 토큰을 저장한 뒤 로그인을 알린다', async () => {
  jest.mocked(saveAuthTokens).mockImplementation(async () => {
    expect(notifySignedIn).not.toHaveBeenCalled();
  });

  await completeSignUp();

  expect(saveAuthTokens).toHaveBeenCalledWith(tokens);
  expect(notifySignedIn).toHaveBeenCalledTimes(1);
});

it('동의 조회를 기다리지 않고 끝나며, 반영한 뒤에 sign_up을 보낸다', async () => {
  let finishSync!: (isSynced: boolean) => void;
  jest.mocked(syncTelemetryConsents).mockReturnValue(
    new Promise((resolve) => {
      finishSync = resolve;
    }),
  );

  await completeSignUp();
  await flush();
  expect(trackEvent).not.toHaveBeenCalled();

  finishSync(true);
  await flush();
  expect(trackEvent).toHaveBeenCalledWith('sign_up', { method: 'kakao' });
});

it('동의를 반영하지 못하면 가입은 끝내고 sign_up은 보내지 않는다', async () => {
  jest.mocked(syncTelemetryConsents).mockResolvedValue(false);

  await expect(completeSignUp()).resolves.toBeUndefined();
  await flush();

  expect(trackEvent).not.toHaveBeenCalled();
});

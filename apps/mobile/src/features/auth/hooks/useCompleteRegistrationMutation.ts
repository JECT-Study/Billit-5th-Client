import { useMutation } from '@tanstack/react-query';

import { trackEvent } from '@/lib/analytics';
import { parseApiError } from '@/lib/apiError';

import { completeRegistration } from '@/features/auth/services/authApi';
import { saveAuthTokens } from '@/features/auth/services/authStorage';
import { clearRegistrationSession } from '@/features/auth/services/clearRegistrationSession';
import { getRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { notifySignedIn } from '@/features/auth/services/sessionEvents';
import { syncTelemetryConsents } from '@/features/settings/services/telemetryConsent';

async function trackSignUp() {
  const [isSynced, provider] = await Promise.all([
    syncTelemetryConsents(),
    getRecentLoginProvider().catch(() => null),
  ]);
  // 그사이 로그아웃했거나 계정이 바뀌었으면 다른 회원의 동의로 보내지 않는다.
  if (!isSynced) return;
  trackEvent(
    'sign_up',
    provider
      ? { method: provider.toLowerCase() as Lowercase<typeof provider> }
      : {},
  );
}

export function useCompleteRegistrationMutation() {
  return useMutation({
    mutationFn: completeRegistration,
    retry: false,
    onSuccess: async (tokens) => {
      await saveAuthTokens(tokens);
      clearRegistrationSession();
      notifySignedIn();
      // 동의 조회가 느려도 온보딩으로 넘어가도록 기다리지 않는다.
      void trackSignUp();
    },
    onError: (error) => {
      if (parseApiError(error)?.status === 401) {
        clearRegistrationSession();
      }
    },
  });
}

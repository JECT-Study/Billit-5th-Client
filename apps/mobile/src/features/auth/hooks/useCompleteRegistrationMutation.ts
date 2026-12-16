import { useMutation } from '@tanstack/react-query';

import { trackEvent } from '@/lib/analytics';
import { parseApiError } from '@/lib/apiError';

import { completeRegistration } from '@/features/auth/services/authApi';
import { saveAuthTokens } from '@/features/auth/services/authStorage';
import { clearRegistrationSession } from '@/features/auth/services/clearRegistrationSession';
import { getRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { notifySignedIn } from '@/features/auth/services/sessionEvents';

export function useCompleteRegistrationMutation() {
  return useMutation({
    mutationFn: completeRegistration,
    retry: false,
    onSuccess: async (tokens) => {
      await saveAuthTokens(tokens);
      clearRegistrationSession();
      notifySignedIn();
      const provider = await getRecentLoginProvider().catch(() => null);
      trackEvent(
        'sign_up',
        provider
          ? { method: provider.toLowerCase() as Lowercase<typeof provider> }
          : {},
      );
    },
    onError: (error) => {
      if (parseApiError(error)?.status === 401) {
        clearRegistrationSession();
      }
    },
  });
}

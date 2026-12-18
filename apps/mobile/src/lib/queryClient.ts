import {
  focusManager,
  MutationCache,
  QueryCache,
  QueryClient,
} from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { AppState, Platform } from 'react-native';

import { reportError } from '@/lib/sentry';

const RETRYABLE_STATUS = new Set([502, 503, 504]);

function isRetryableError(error: unknown) {
  if (!isAxiosError(error)) return false;
  const status = error.response?.status;
  return status === undefined || RETRYABLE_STATUS.has(status);
}

// 컴포넌트 밖에서 한 번만 만든다. 가입 세션을 지울 때도 이 인스턴스를 쓴다.
export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: (error) => reportError(error) }),
  mutationCache: new MutationCache({ onError: (error) => reportError(error) }),
  defaultOptions: {
    queries: {
      retry: (failureCount, error) =>
        isRetryableError(error) && failureCount < 3,
    },
  },
});

// React Native에는 브라우저 창 포커스가 없어, 앱이 다시 앞으로 오는 것을 포커스로 알려 준다.
// 그러면 화면에 떠 있는 쿼리가 다시 앞으로 왔을 때 새 데이터를 받는다. 웹은 기본 동작을 쓴다.
export function connectQueryFocusToAppState() {
  if (Platform.OS === 'web') return;
  focusManager.setEventListener((handleFocus) => {
    const subscription = AppState.addEventListener('change', (status) => {
      handleFocus(status === 'active');
    });
    return () => subscription.remove();
  });
}

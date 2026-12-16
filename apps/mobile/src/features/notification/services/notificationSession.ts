import { hasStoredSession } from '@/features/auth/services/authStorage';

export async function isSignedIn() {
  // 목 API 모드는 로그인 없이 시작한다.
  if (__DEV__ && process.env.EXPO_PUBLIC_USE_MOCK_API === 'true') return true;
  return hasStoredSession();
}

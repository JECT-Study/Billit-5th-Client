import { clearAppleFullName } from '@/features/auth/services/appleFullNameCache';
import { clearLocalSession } from '@/features/auth/services/clearLocalSession';
import { clearRegistrationSession } from '@/features/auth/services/clearRegistrationSession';
import { clearRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import {
  clearSocialSession,
  type SocialProvider,
} from '@/features/auth/services/socialSignIn';
import {
  blockRefresh,
  unblockRefresh,
  waitForPendingRefresh,
} from '@/features/auth/services/tokenRefresh';

// 서버 탈퇴 성공 후에만 실행한다. SDK 오류가 로컬 세션 정리를 막지 않도록 한다.
export async function finishWithdrawal(provider: SocialProvider) {
  blockRefresh();
  try {
    await waitForPendingRefresh();
    clearRegistrationSession();
    clearAppleFullName();
    const results = await Promise.allSettled([
      clearRecentLoginProvider(),
      clearSocialSession(provider),
    ]);
    if (results.some((result) => result.status === 'rejected')) {
      console.warn(
        '탈퇴 후 최근 로그인 정보 또는 소셜 세션을 정리하지 못했습니다.',
      );
    }
    await clearLocalSession('withdrawal');
  } finally {
    unblockRefresh();
  }
}

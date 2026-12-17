import { clearAppleFullName } from '@/features/auth/services/appleFullNameCache';
import { clearLocalSession } from '@/features/auth/services/clearLocalSession';
import { clearRegistrationSession } from '@/features/auth/services/clearRegistrationSession';
import { clearRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { startPostWithdrawalCleanup } from '@/features/auth/services/socialCleanupGate';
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
    startPostWithdrawalCleanup([
      () => clearRecentLoginProvider(),
      () => clearSocialSession(provider),
    ]);
    await waitForPendingRefresh();
    clearRegistrationSession();
    clearAppleFullName();
    await clearLocalSession('withdrawal');
  } finally {
    unblockRefresh();
  }
}

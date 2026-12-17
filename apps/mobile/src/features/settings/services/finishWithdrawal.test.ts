import { clearAppleFullName } from '@/features/auth/services/appleFullNameCache';
import { clearLocalSession } from '@/features/auth/services/clearLocalSession';
import { clearRegistrationSession } from '@/features/auth/services/clearRegistrationSession';
import { clearRecentLoginProvider } from '@/features/auth/services/recentLoginStorage';
import { waitForSocialCleanup } from '@/features/auth/services/socialCleanupGate';
import { clearSocialSession } from '@/features/auth/services/socialSignIn';
import {
  blockRefresh,
  unblockRefresh,
  waitForPendingRefresh,
} from '@/features/auth/services/tokenRefresh';
import { finishWithdrawal } from './finishWithdrawal';

jest.mock('@/features/auth/services/appleFullNameCache', () => ({
  clearAppleFullName: jest.fn(),
}));
jest.mock('@/features/auth/services/clearLocalSession', () => ({
  clearLocalSession: jest.fn(),
}));
jest.mock('@/features/auth/services/clearRegistrationSession', () => ({
  clearRegistrationSession: jest.fn(),
}));
jest.mock('@/features/auth/services/recentLoginStorage', () => ({
  clearRecentLoginProvider: jest.fn(),
}));
jest.mock('@/features/auth/services/socialSignIn', () => ({
  clearSocialSession: jest.fn(),
}));
jest.mock('@/features/auth/services/tokenRefresh', () => ({
  blockRefresh: jest.fn(),
  unblockRefresh: jest.fn(),
  waitForPendingRefresh: jest.fn(),
}));

beforeEach(() => jest.resetAllMocks());

it('갱신을 차단하고 소셜 SDK가 실패해도 로컬 세션을 정리한다', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  const order: string[] = [];
  jest.mocked(blockRefresh).mockImplementation(() => {
    order.push('block');
  });
  jest.mocked(waitForPendingRefresh).mockImplementation(async () => {
    order.push('wait');
  });
  jest.mocked(clearSocialSession).mockRejectedValue(new Error('SDK error'));
  jest.mocked(clearLocalSession).mockImplementation(async () => {
    order.push('clear');
  });
  jest.mocked(unblockRefresh).mockImplementation(() => {
    order.push('unblock');
  });
  await finishWithdrawal('KAKAO');
  expect(order).toEqual(['block', 'wait', 'clear', 'unblock']);
  expect(clearSocialSession).toHaveBeenCalledWith('KAKAO');
  expect(clearRecentLoginProvider).toHaveBeenCalled();
  expect(clearRegistrationSession).toHaveBeenCalled();
  expect(clearAppleFullName).toHaveBeenCalled();
  expect(clearLocalSession).toHaveBeenCalledWith('withdrawal');
  await waitForSocialCleanup();
  warn.mockRestore();
});

it('로컬 정리가 실패해도 갱신 차단을 해제한다', async () => {
  jest.mocked(clearLocalSession).mockRejectedValue(new Error('storage error'));
  await expect(finishWithdrawal('APPLE')).rejects.toThrow('storage error');
  expect(unblockRefresh).toHaveBeenCalled();
  await waitForSocialCleanup();
});

it.each(['social', 'recent'] as const)(
  '%s 정리가 끝나지 않아도 탈퇴 후 로컬 정리를 완료한다',
  async (pending) => {
    let resolveCleanup!: () => void;
    const unfinished = new Promise<void>((resolve) => {
      resolveCleanup = resolve;
    });
    if (pending === 'social') {
      jest.mocked(clearSocialSession).mockReturnValue(unfinished);
    } else {
      jest.mocked(clearRecentLoginProvider).mockReturnValue(unfinished);
    }

    await expect(finishWithdrawal('KAKAO')).resolves.toBeUndefined();
    expect(clearLocalSession).toHaveBeenCalledWith('withdrawal');
    expect(unblockRefresh).toHaveBeenCalled();

    resolveCleanup();
    await waitForSocialCleanup();
  },
);

it('최근 로그인 정보 삭제가 실패해도 로컬 정리를 완료한다', async () => {
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  jest.mocked(clearRecentLoginProvider).mockRejectedValue(new Error('storage'));

  await expect(finishWithdrawal('APPLE')).resolves.toBeUndefined();
  expect(clearLocalSession).toHaveBeenCalledWith('withdrawal');
  await waitForSocialCleanup();
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

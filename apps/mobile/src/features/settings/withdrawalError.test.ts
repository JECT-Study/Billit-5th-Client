import { SessionExpiredError } from '@/features/auth/services/tokenRefresh';
import {
  getWithdrawalErrorMessage,
  getWithdrawalFailure,
} from './withdrawalError';

describe('탈퇴 요청 오류', () => {
  it('400 요청 오류와 인증 오류를 구분한다', () => {
    expect(
      getWithdrawalFailure({ isAxiosError: true, response: { status: 400 } }),
    ).toBe('invalid');
    expect(
      getWithdrawalFailure({ isAxiosError: true, response: { status: 401 } }),
    ).toBe('unauthorized');
    expect(getWithdrawalFailure(new SessionExpiredError())).toBe(
      'unauthorized',
    );
  });

  it('응답을 받지 못했거나 서버 오류면 탈퇴 결과를 단정하지 않는다', () => {
    for (const error of [
      { isAxiosError: true },
      { isAxiosError: true, response: { status: 500 } },
    ]) {
      expect(getWithdrawalErrorMessage(getWithdrawalFailure(error))).toBe(
        '탈퇴 처리 결과를 확인하지 못했어요. 다시 확인해 주세요.',
      );
    }
  });
});

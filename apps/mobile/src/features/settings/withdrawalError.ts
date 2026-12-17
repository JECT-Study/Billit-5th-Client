import { SessionExpiredError } from '@/features/auth/services/tokenRefresh';
import { parseApiError } from '@/lib/apiError';

export type WithdrawalFailure = 'invalid' | 'unauthorized' | 'unknown';

// 서버 응답이 없거나 5xx인 경우에는 탈퇴 처리 여부를 단정할 수 없다.
export function getWithdrawalFailure(error: unknown): WithdrawalFailure {
  if (error instanceof SessionExpiredError) return 'unauthorized';
  const status = parseApiError(error)?.status;
  if (status === 400) return 'invalid';
  if (status === 401) return 'unauthorized';
  return 'unknown';
}

export function getWithdrawalErrorMessage(failure: WithdrawalFailure) {
  switch (failure) {
    case 'invalid':
      return '탈퇴 요청 정보를 확인한 후 다시 시도해 주세요.';
    case 'unauthorized':
      return '로그인이 만료되었어요. 다시 로그인해 주세요.';
    case 'unknown':
      return '탈퇴 처리 결과를 확인하지 못했어요. 다시 확인해 주세요.';
  }
}

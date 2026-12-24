import type {
  WithdrawalReason,
  WithdrawalRequest,
} from '@/features/settings/services/withdrawalApi';

// 기타 사유 직접 입력은 개인정보가 담길 수 있어 받지 않는다. 사유 목록만 보낸다.
export function createWithdrawalRequest(
  reasons: WithdrawalReason[],
): WithdrawalRequest {
  return { reasons: [...new Set(reasons)] };
}

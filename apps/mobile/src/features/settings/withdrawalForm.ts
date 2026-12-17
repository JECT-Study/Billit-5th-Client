import type {
  WithdrawalReason,
  WithdrawalRequest,
} from '@/features/settings/services/withdrawalApi';

// 입력 이벤트가 연속으로 들어와도 같은 사유는 한 번만 선택한다.
export function selectWithdrawalReason(
  reasons: WithdrawalReason[],
  reason: WithdrawalReason,
): WithdrawalReason[] {
  return reasons.includes(reason) ? reasons : [...reasons, reason];
}

export function createWithdrawalRequest(
  reasons: WithdrawalReason[],
  otherText: string,
): WithdrawalRequest {
  const uniqueReasons = [...new Set(reasons)];
  const text = otherText.trim();
  return {
    reasons: uniqueReasons,
    ...(uniqueReasons.includes('ETC') && text ? { otherReasonText: text } : {}),
  };
}

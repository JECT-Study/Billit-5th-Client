import { parseApiError } from '@/lib/apiError';

export const EDIT_LOCK_EXTEND_LEAD_MS = 60 * 1000;

export const EXPENSE_EDIT_LOCKED_MESSAGE =
  '다른 참여자가 편집 중이라 수정할 수 없어요.';
export const EXPENSE_SETTLEMENT_LOCKED_MESSAGE =
  '정산이 진행 중이라 내역을 수정할 수 없어요.';
// 임시 문구(디자이너 확인 전)
export const EDIT_LOCK_EXPIRED_MESSAGE =
  '수정 가능 시간이 지났어요. 다시 시도해주세요.';
const EDIT_LOCK_FAILED_MESSAGE =
  '지출 내역을 수정할 수 없어요. 잠시 후 다시 시도해주세요.';

export function getEditLockErrorMessage(error: unknown) {
  const apiError = parseApiError(error);
  if (apiError?.status === 409) {
    switch (apiError.code) {
      case 'EXPENSE_EDIT_LOCKED':
        return EXPENSE_EDIT_LOCKED_MESSAGE;
      case 'EXPENSE_SETTLEMENT_LOCKED':
        return EXPENSE_SETTLEMENT_LOCKED_MESSAGE;
      case 'EXPENSE_EDIT_LOCK_INVALID':
        return EDIT_LOCK_EXPIRED_MESSAGE;
    }
  }
  return apiError?.message ?? EDIT_LOCK_FAILED_MESSAGE;
}

export function isEditLockInvalidError(error: unknown) {
  const apiError = parseApiError(error);
  return (
    apiError?.status === 409 && apiError.code === 'EXPENSE_EDIT_LOCK_INVALID'
  );
}

export function isEditLockExpired(expiresAt: string, now: number) {
  const expiresTime = Date.parse(expiresAt);
  return Number.isNaN(expiresTime) || expiresTime <= now;
}

export function getNextExtendDelay(expiresAt: string, now: number) {
  const expiresTime = Date.parse(expiresAt);
  if (Number.isNaN(expiresTime)) return 0;
  return Math.max(0, expiresTime - EDIT_LOCK_EXTEND_LEAD_MS - now);
}

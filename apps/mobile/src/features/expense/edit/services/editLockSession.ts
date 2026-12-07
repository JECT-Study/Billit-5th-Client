import {
  getNextExtendDelay,
  isEditLockExpired,
  isEditLockInvalidError,
} from '@/features/expense/edit/editLock';
import {
  extendExpenseEditLock,
  releaseExpenseEditLock,
} from '@/features/expense/services/expenseApi';

// 네트워크 오류로 연장에 실패하면 이 간격으로 다시 시도한다(만료 전까지만).
export const EDIT_LOCK_RETRY_MS = 10 * 1000;

type EditLockSessionOptions = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  expiresAt: string;
  onInvalid: () => void;
  now?: () => number;
};

type EditLockState = 'active' | 'saved' | 'released' | 'invalid';

export function createEditLockSession({
  tripId,
  expenseId,
  lockToken,
  expiresAt: initialExpiresAt,
  onInvalid,
  now = Date.now,
}: EditLockSessionOptions) {
  let expiresAt = initialExpiresAt;
  let state: EditLockState = 'active';
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isExtending = false;

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function invalidate() {
    if (state !== 'active') return;
    state = 'invalid';
    clearTimer();
    onInvalid();
  }

  function schedule(delay = getNextExtendDelay(expiresAt, now())) {
    clearTimer();
    if (state !== 'active') return;
    timer = setTimeout(() => void extend(), delay);
  }

  async function extend() {
    if (state !== 'active' || isExtending) return;
    if (isEditLockExpired(expiresAt, now())) {
      invalidate();
      return;
    }
    isExtending = true;
    clearTimer();
    try {
      const result = await extendExpenseEditLock(tripId, expenseId, lockToken);
      if (state !== 'active') return;
      expiresAt = result.expiresAt;
      schedule();
    } catch (cause) {
      if (state !== 'active') return;
      if (isEditLockInvalidError(cause)) {
        invalidate();
        return;
      }
      const untilExpiry = Math.max(0, Date.parse(expiresAt) - now());
      schedule(Math.min(EDIT_LOCK_RETRY_MS, untilExpiry));
    } finally {
      isExtending = false;
    }
  }

  // 응답은 기다리지 않는다. 이미 해제됐거나 만료됐어도 서버는 204를 준다.
  function release() {
    if (state !== 'active') return;
    state = 'released';
    clearTimer();
    releaseExpenseEditLock(tripId, expenseId, lockToken).catch(() => {});
  }

  // 수정에 성공하면 서버가 잠금을 해제하므로 해제 요청을 보내지 않는다.
  function markSaved() {
    if (state !== 'active') return;
    state = 'saved';
    clearTimer();
  }

  function isValid() {
    return state === 'active' && !isEditLockExpired(expiresAt, now());
  }

  return { start: () => schedule(), extend, release, markSaved, isValid };
}

export type EditLockSession = ReturnType<typeof createEditLockSession>;

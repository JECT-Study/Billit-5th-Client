import {
  EDIT_LOCK_DURATION_MS,
  EDIT_LOCK_EXTEND_MS,
  getNextExtendDelay,
  isEditLockInvalidError,
} from '@/features/expense/edit/editLock';
import {
  extendExpenseEditLock,
  releaseExpenseEditLock,
} from '@/features/expense/services/expenseApi';

export const EDIT_LOCK_RETRY_MS = 10 * 1000;

type EditLockSessionOptions = {
  tripId: string;
  expenseId: string;
  lockToken: string;
  onInvalid: () => void;
  now?: () => number;
};

type EditLockState = 'active' | 'saved' | 'released' | 'invalid';

// 기기 시계가 틀릴 수 있어 서버의 expiresAt과 비교하지 않고, 세션 시작부터 흐른 시간으로 연장 시점을 정한다.
// 만료 판정은 서버의 409 EXPENSE_EDIT_LOCK_INVALID에만 맡긴다.
export function createEditLockSession({
  tripId,
  expenseId,
  lockToken,
  onInvalid,
  now = Date.now,
}: EditLockSessionOptions) {
  let localExpiresAt = now() + EDIT_LOCK_DURATION_MS;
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

  function schedule(delay = getNextExtendDelay(localExpiresAt, now())) {
    clearTimer();
    if (state !== 'active') return;
    timer = setTimeout(() => void extend(), delay);
  }

  async function extend() {
    if (state !== 'active' || isExtending) return;
    isExtending = true;
    clearTimer();
    try {
      await extendExpenseEditLock(tripId, expenseId, lockToken);
      if (state !== 'active') return;
      localExpiresAt += EDIT_LOCK_EXTEND_MS;
      schedule();
    } catch (cause) {
      if (state !== 'active') return;
      if (isEditLockInvalidError(cause)) {
        invalidate();
        return;
      }
      schedule(
        Math.max(EDIT_LOCK_RETRY_MS, getNextExtendDelay(localExpiresAt, now())),
      );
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
    return state === 'active';
  }

  return { start: () => schedule(), extend, release, markSaved, isValid };
}

export type EditLockSession = ReturnType<typeof createEditLockSession>;

import type { AppStateStatus } from 'react-native';

import { parseApiError } from '@/lib/apiError';

// 서버 만료 시각과 기기 시각을 비교하지 않고 응답 후 경과 시간으로 연장한다.
export const LOCK_RENEW_INTERVAL_MS = 9 * 60 * 1000;
export const LOCK_RETRY_INTERVAL_MS = 10 * 1000;

type Options = {
  extend: () => Promise<unknown>;
  isActive: () => boolean;
  onTerminalError: (error: unknown) => void;
};

export function createSettlementLockRenewal({
  extend,
  isActive,
  onTerminalError,
}: Options) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let isStopped = false;
  let isForeground = true;
  let isExtending = false;

  function clearTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function schedule(delay: number) {
    clearTimer();
    if (!isStopped && isForeground && isActive())
      timer = setTimeout(() => void renew(), delay);
  }

  async function renew() {
    if (isStopped || !isForeground || !isActive() || isExtending) return;
    isExtending = true;
    clearTimer();
    try {
      await extend();
      schedule(LOCK_RENEW_INTERVAL_MS);
    } catch (error) {
      if (isStopped || !isActive()) return;
      const status = parseApiError(error)?.status;
      if (status === 403 || status === 404 || status === 409)
        onTerminalError(error);
      else schedule(LOCK_RETRY_INTERVAL_MS);
    } finally {
      isExtending = false;
    }
  }

  function onAppStateChange(state: AppStateStatus) {
    isForeground = state !== 'background' && state !== 'inactive';
    clearTimer();
    if (isForeground) void renew();
  }

  function start(isRestored: boolean, currentState: AppStateStatus) {
    isForeground = currentState !== 'background' && currentState !== 'inactive';
    if (isRestored) void renew();
    else schedule(LOCK_RENEW_INTERVAL_MS);
  }

  function stop() {
    isStopped = true;
    clearTimer();
  }

  return { start, onAppStateChange, stop };
}

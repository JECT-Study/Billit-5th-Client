import type { InternalAxiosRequestConfig } from 'axios';

import { toApiError } from '@/mocks/mockHttp';

import {
  createSettlementLockRenewal,
  LOCK_RENEW_INTERVAL_MS,
  LOCK_RETRY_INTERVAL_MS,
} from './settlementLockRenewal';

const config = { headers: {} } as InternalAxiosRequestConfig;

function createRenewal(extend = jest.fn().mockResolvedValue(undefined)) {
  const onTerminalError = jest.fn();
  const renewal = createSettlementLockRenewal({
    extend,
    isActive: () => true,
    onTerminalError,
  });
  return { renewal, extend, onTerminalError };
}

beforeEach(() => {
  // 서버 시각과 다른 기기 시각이어도 연장 간격은 동일해야 한다.
  jest.useFakeTimers({ now: Date.parse('2030-01-01T00:00:00Z') });
});
afterEach(() => {
  jest.useRealTimers();
});

it('새 준비는 응답 이후 9분마다 연장한다', async () => {
  const { renewal, extend } = createRenewal();
  renewal.start(false, 'active');

  await jest.advanceTimersByTimeAsync(LOCK_RENEW_INTERVAL_MS - 1);
  expect(extend).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(extend).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(LOCK_RENEW_INTERVAL_MS);
  expect(extend).toHaveBeenCalledTimes(2);
  renewal.stop();
});

it('복원한 준비와 백그라운드에서 돌아온 준비는 즉시 연장한다', async () => {
  const { renewal, extend } = createRenewal();
  renewal.start(true, 'active');
  expect(extend).toHaveBeenCalledTimes(1);
  await Promise.resolve();

  renewal.onAppStateChange('background');
  await jest.advanceTimersByTimeAsync(LOCK_RENEW_INTERVAL_MS);
  expect(extend).toHaveBeenCalledTimes(1);

  renewal.onAppStateChange('active');
  expect(extend).toHaveBeenCalledTimes(2);
  renewal.stop();
});

it('백그라운드에서 복원한 준비는 활성화될 때 연장한다', () => {
  const { renewal, extend } = createRenewal();
  renewal.start(true, 'background');
  expect(extend).not.toHaveBeenCalled();

  renewal.onAppStateChange('active');
  expect(extend).toHaveBeenCalledTimes(1);
  renewal.stop();
});

it('통신 오류는 10초 뒤 재시도하고 서버의 409는 종료한다', async () => {
  const extend = jest
    .fn()
    .mockRejectedValueOnce(new Error('network error'))
    .mockRejectedValueOnce(
      toApiError(config, 409, 'SETTLEMENT_PREPARATION_INVALID', '만료'),
    );
  const { renewal, onTerminalError } = createRenewal(extend);
  renewal.start(true, 'active');
  await Promise.resolve();

  await jest.advanceTimersByTimeAsync(LOCK_RETRY_INTERVAL_MS - 1);
  expect(extend).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(extend).toHaveBeenCalledTimes(2);
  expect(onTerminalError).toHaveBeenCalledTimes(1);

  await jest.advanceTimersByTimeAsync(LOCK_RENEW_INTERVAL_MS);
  expect(extend).toHaveBeenCalledTimes(2);
  renewal.stop();
});

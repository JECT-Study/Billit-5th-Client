import { createEditLockSession, EDIT_LOCK_RETRY_MS } from './editLockSession';
import {
  extendExpenseEditLock,
  releaseExpenseEditLock,
} from '@/features/expense/services/expenseApi';
import { toApiError, toNetworkError } from '@/mocks/mockHttp';
import type { InternalAxiosRequestConfig } from 'axios';

jest.mock('@/features/expense/services/expenseApi', () => ({
  extendExpenseEditLock: jest.fn(),
  releaseExpenseEditLock: jest.fn(),
}));

const config = { headers: {} } as InternalAxiosRequestConfig;
const START = Date.parse('2026-11-30T03:00:00Z');
const lockInvalid = () =>
  toApiError(config, 409, 'EXPENSE_EDIT_LOCK_INVALID', '무효');

function createSession(expiresAt = '2026-11-30T03:05:00Z') {
  const onInvalid = jest.fn();
  const session = createEditLockSession({
    tripId: '1',
    expenseId: '501',
    lockToken: 'token',
    expiresAt,
    onInvalid,
    now: () => Date.now(),
  });
  return { session, onInvalid };
}

beforeEach(() => {
  jest.useFakeTimers({ now: START });
  jest.mocked(releaseExpenseEditLock).mockResolvedValue();
});
afterEach(() => {
  jest.useRealTimers();
  jest.resetAllMocks();
});

it('만료 60초 전에 연장하고 새 만료 시각으로 다음 연장을 예약한다', async () => {
  jest
    .mocked(extendExpenseEditLock)
    .mockResolvedValueOnce({ expiresAt: '2026-11-30T03:07:00Z' })
    .mockResolvedValueOnce({ expiresAt: '2026-11-30T03:09:00Z' });
  const { session } = createSession();
  session.start();

  await jest.advanceTimersByTimeAsync(239_999);
  expect(extendExpenseEditLock).not.toHaveBeenCalled();
  await jest.advanceTimersByTimeAsync(1);
  expect(extendExpenseEditLock).toHaveBeenCalledWith('1', '501', 'token');

  // 03:04 연장 → 새 만료 03:07 → 03:06에 다시 연장
  await jest.advanceTimersByTimeAsync(119_999);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(2);
});

it('연장이 EXPENSE_EDIT_LOCK_INVALID로 실패하면 무효로 알리고 더 연장하지 않는다', async () => {
  jest.mocked(extendExpenseEditLock).mockRejectedValue(lockInvalid());
  const { session, onInvalid } = createSession();
  session.start();

  await jest.advanceTimersByTimeAsync(240_000);
  expect(onInvalid).toHaveBeenCalledTimes(1);
  expect(session.isValid()).toBe(false);
  await jest.advanceTimersByTimeAsync(600_000);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
});

it('네트워크 오류면 만료 전까지 다시 시도하고, 만료되면 무효로 알린다', async () => {
  jest.mocked(extendExpenseEditLock).mockRejectedValue(toNetworkError(config));
  const { session, onInvalid } = createSession();
  session.start();

  await jest.advanceTimersByTimeAsync(240_000);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(EDIT_LOCK_RETRY_MS);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(2);
  expect(onInvalid).not.toHaveBeenCalled();

  await jest.advanceTimersByTimeAsync(60_000);
  expect(onInvalid).toHaveBeenCalledTimes(1);
});

it('이미 만료된 잠금으로 연장을 시도하면 요청 없이 무효로 알린다', async () => {
  const { session, onInvalid } = createSession('2026-11-30T02:59:00Z');
  await session.extend();
  expect(extendExpenseEditLock).not.toHaveBeenCalled();
  expect(onInvalid).toHaveBeenCalledTimes(1);
});

it('release는 한 번만 해제 요청을 보내고 타이머를 멈춘다', async () => {
  const { session } = createSession();
  session.start();
  session.release();
  session.release();
  expect(releaseExpenseEditLock).toHaveBeenCalledTimes(1);
  expect(releaseExpenseEditLock).toHaveBeenCalledWith('1', '501', 'token');
  await jest.advanceTimersByTimeAsync(600_000);
  expect(extendExpenseEditLock).not.toHaveBeenCalled();
});

it('해제 요청이 실패해도 오류를 던지지 않는다', async () => {
  jest.mocked(releaseExpenseEditLock).mockRejectedValue(new Error('x'));
  const { session } = createSession();
  expect(() => session.release()).not.toThrow();
  await jest.advanceTimersByTimeAsync(0);
});

it('저장에 성공한 뒤에는 해제 요청을 보내지 않는다', () => {
  const { session } = createSession();
  session.markSaved();
  session.release();
  expect(releaseExpenseEditLock).not.toHaveBeenCalled();
  expect(session.isValid()).toBe(false);
});

it('연장 요청 중에 해제되면 응답이 와도 다음 연장을 예약하지 않는다', async () => {
  let resolveExtend: (value: { expiresAt: string }) => void = () => {};
  jest.mocked(extendExpenseEditLock).mockReturnValue(
    new Promise((resolve) => {
      resolveExtend = resolve;
    }),
  );
  const { session } = createSession();
  void session.extend();
  session.release();
  resolveExtend({ expiresAt: '2026-11-30T03:07:00Z' });
  await jest.advanceTimersByTimeAsync(600_000);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
});

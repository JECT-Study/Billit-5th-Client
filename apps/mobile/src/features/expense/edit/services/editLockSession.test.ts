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
const HOUR = 60 * 60 * 1000;
const lockInvalid = () =>
  toApiError(config, 409, 'EXPENSE_EDIT_LOCK_INVALID', '무효');

function createSession(clockSkew = 0) {
  const onInvalid = jest.fn();
  const session = createEditLockSession({
    tripId: '1',
    expenseId: '501',
    lockToken: 'token',
    onInvalid,
    now: () => Date.now() + clockSkew,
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

it('시작 4분 뒤에 연장하고, 연장에 성공할 때마다 2분 뒤에 다시 연장한다', async () => {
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

  await jest.advanceTimersByTimeAsync(119_999);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(2);
});

it.each([
  ['빠른', HOUR],
  ['느린', -HOUR],
])(
  '기기 시계가 %s 경우에도 같은 시점에 연장하고 무효로 보지 않는다',
  async (_, clockSkew) => {
    jest
      .mocked(extendExpenseEditLock)
      .mockResolvedValueOnce({ expiresAt: '2026-11-30T03:07:00Z' })
      .mockResolvedValueOnce({ expiresAt: '2026-11-30T03:09:00Z' });
    const { session, onInvalid } = createSession(clockSkew);
    session.start();
    expect(session.isValid()).toBe(true);

    await jest.advanceTimersByTimeAsync(239_999);
    expect(extendExpenseEditLock).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(120_000);
    expect(extendExpenseEditLock).toHaveBeenCalledTimes(2);

    expect(onInvalid).not.toHaveBeenCalled();
    expect(session.isValid()).toBe(true);
  },
);

it('앱 복귀로 바로 연장해도 기기 시계와 관계없이 서버에 요청한다', async () => {
  jest
    .mocked(extendExpenseEditLock)
    .mockResolvedValue({ expiresAt: '2026-11-30T03:07:00Z' });
  const { session, onInvalid } = createSession(HOUR);
  await session.extend();
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
  expect(onInvalid).not.toHaveBeenCalled();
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

it('네트워크 오류면 로컬 만료가 지나도 무효로 보지 않고, 서버가 409를 줄 때 무효로 알린다', async () => {
  jest.mocked(extendExpenseEditLock).mockRejectedValue(toNetworkError(config));
  const { session, onInvalid } = createSession();
  session.start();

  await jest.advanceTimersByTimeAsync(240_000);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(EDIT_LOCK_RETRY_MS);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(2);

  await jest.advanceTimersByTimeAsync(120_000);
  expect(onInvalid).not.toHaveBeenCalled();
  expect(session.isValid()).toBe(true);

  jest.mocked(extendExpenseEditLock).mockRejectedValue(lockInvalid());
  await jest.advanceTimersByTimeAsync(EDIT_LOCK_RETRY_MS);
  expect(onInvalid).toHaveBeenCalledTimes(1);
});

it('연장 시점 전에 네트워크 오류가 나면 원래 연장 시점까지 기다린다', async () => {
  jest
    .mocked(extendExpenseEditLock)
    .mockRejectedValueOnce(toNetworkError(config))
    .mockResolvedValue({ expiresAt: '2026-11-30T03:07:00Z' });
  const { session } = createSession();
  await session.extend();
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);

  await jest.advanceTimersByTimeAsync(239_999);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(1);
  await jest.advanceTimersByTimeAsync(1);
  expect(extendExpenseEditLock).toHaveBeenCalledTimes(2);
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

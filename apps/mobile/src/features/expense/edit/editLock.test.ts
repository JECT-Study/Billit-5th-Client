import { AxiosError, type InternalAxiosRequestConfig } from 'axios';

import {
  EDIT_LOCK_EXPIRED_MESSAGE,
  EDIT_LOCK_EXTEND_LEAD_MS,
  EXPENSE_EDIT_LOCKED_MESSAGE,
  EXPENSE_SETTLEMENT_LOCKED_MESSAGE,
  getEditLockErrorMessage,
  getNextExtendDelay,
  isEditLockExpired,
  isEditLockInvalidError,
} from './editLock';
import { toApiError, toNetworkError } from '@/mocks/mockHttp';

const config = { headers: {} } as InternalAxiosRequestConfig;
const conflict = (code: string) => toApiError(config, 409, code, '서버 메시지');

describe('getEditLockErrorMessage', () => {
  it('409 코드별 디자인 문구를 쓴다', () => {
    expect(getEditLockErrorMessage(conflict('EXPENSE_EDIT_LOCKED'))).toBe(
      EXPENSE_EDIT_LOCKED_MESSAGE,
    );
    expect(getEditLockErrorMessage(conflict('EXPENSE_SETTLEMENT_LOCKED'))).toBe(
      EXPENSE_SETTLEMENT_LOCKED_MESSAGE,
    );
    expect(getEditLockErrorMessage(conflict('EXPENSE_EDIT_LOCK_INVALID'))).toBe(
      EDIT_LOCK_EXPIRED_MESSAGE,
    );
  });

  it('그 밖의 오류는 서버 메시지, 없으면 기본 문구를 쓴다', () => {
    expect(
      getEditLockErrorMessage(
        toApiError(config, 403, 'COMMON_FORBIDDEN', '권한이 없습니다.'),
      ),
    ).toBe('권한이 없습니다.');
    expect(getEditLockErrorMessage(conflict('OTHER'))).toBe('서버 메시지');
    expect(getEditLockErrorMessage(toNetworkError(config))).toMatch(
      /다시 시도/,
    );
    expect(getEditLockErrorMessage(new Error('x'))).toMatch(/다시 시도/);
  });
});

it('isEditLockInvalidError는 409 EXPENSE_EDIT_LOCK_INVALID만 찾는다', () => {
  expect(isEditLockInvalidError(conflict('EXPENSE_EDIT_LOCK_INVALID'))).toBe(
    true,
  );
  expect(isEditLockInvalidError(conflict('EXPENSE_EDIT_LOCKED'))).toBe(false);
  expect(isEditLockInvalidError(new AxiosError('x'))).toBe(false);
});

describe('잠금 타이머', () => {
  const now = Date.parse('2026-11-30T03:00:00Z');

  it('만료 60초 전에 연장하도록 기다릴 시간을 계산한다', () => {
    expect(EDIT_LOCK_EXTEND_LEAD_MS).toBe(60_000);
    expect(getNextExtendDelay('2026-11-30T03:05:00Z', now)).toBe(240_000);
    // 연장 응답(기존 만료 + 2분)으로 다음 연장을 예약한다.
    expect(getNextExtendDelay('2026-11-30T03:07:00Z', now + 240_000)).toBe(
      120_000,
    );
  });

  it('연장 시점이 지났거나 시각을 읽을 수 없으면 바로 연장한다', () => {
    expect(getNextExtendDelay('2026-11-30T03:00:30Z', now)).toBe(0);
    expect(getNextExtendDelay('2026-11-30T02:59:00Z', now)).toBe(0);
    expect(getNextExtendDelay('invalid', now)).toBe(0);
  });

  it('만료 시각이 지났거나 읽을 수 없으면 만료로 본다', () => {
    expect(isEditLockExpired('2026-11-30T03:00:01Z', now)).toBe(false);
    expect(isEditLockExpired('2026-11-30T03:00:00Z', now)).toBe(true);
    expect(isEditLockExpired('invalid', now)).toBe(true);
  });
});

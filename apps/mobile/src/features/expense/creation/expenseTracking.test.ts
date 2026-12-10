import { AxiosError, AxiosHeaders } from 'axios';

import {
  completeExpenseTracking,
  failExpenseTracking,
  markReceiptApplied,
  startExpenseTracking,
  toExpenseErrorType,
} from '@/features/expense/creation/expenseTracking';
import { trackEvent } from '@/lib/analytics';

jest.mock('@/lib/analytics', () => ({
  ...jest.requireActual('@/lib/analytics'),
  trackEvent: jest.fn(),
}));

function apiError(status: number) {
  const headers = new AxiosHeaders();
  return new AxiosError('error', undefined, { headers }, undefined, {
    status,
    statusText: '',
    headers: {},
    config: { headers },
    data: {},
  });
}

describe('expenseTracking', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers({ now: 0 });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('등록 흐름을 시작하고 저장까지 걸린 시간을 기록한다', () => {
    startExpenseTracking('manual');
    jest.setSystemTime(42_400);
    completeExpenseTracking('BY_ITEM');

    expect(trackEvent).toHaveBeenNthCalledWith(1, 'start_expense', {
      entry_method: 'manual',
    });
    expect(trackEvent).toHaveBeenNthCalledWith(2, 'complete_expense', {
      entry_method: 'manual',
      split_method: 'itemized',
      elapsed_sec: 42,
    });
  });

  it('수기 입력 중 영수증을 불러오면 영수증 방식으로 기록한다', () => {
    startExpenseTracking('manual');
    markReceiptApplied();
    completeExpenseTracking('EQUAL');

    expect(trackEvent).toHaveBeenLastCalledWith(
      'complete_expense',
      expect.objectContaining({
        entry_method: 'receipt',
        split_method: 'equal',
      }),
    );
  });

  it('빠른 입력은 영수증을 적용해도 빠른 입력으로 남긴다', () => {
    startExpenseTracking('quick');
    markReceiptApplied();
    completeExpenseTracking('EQUAL');

    expect(trackEvent).toHaveBeenLastCalledWith(
      'complete_expense',
      expect.objectContaining({ entry_method: 'quick' }),
    );
  });

  it('저장 완료는 한 흐름에 한 번만 기록한다', () => {
    startExpenseTracking('manual');
    completeExpenseTracking('EQUAL');
    completeExpenseTracking('EQUAL');

    expect(trackEvent).toHaveBeenCalledTimes(2);
  });

  it('저장 실패를 오류 유형과 함께 기록한다', () => {
    startExpenseTracking('receipt');
    failExpenseTracking(apiError(400));

    expect(trackEvent).toHaveBeenLastCalledWith('fail_expense', {
      entry_method: 'receipt',
      error_type: 'validation',
    });
  });

  it.each([
    [apiError(422), 'validation'],
    [apiError(503), 'server'],
    [new Error('network'), 'network'],
  ])('오류를 유형으로 나눈다 (%#)', (error, expected) => {
    expect(toExpenseErrorType(error)).toBe(expected);
  });
});

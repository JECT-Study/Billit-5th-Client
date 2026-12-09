import { parseApiError } from '@/lib/apiError';
import {
  toElapsedSec,
  trackEvent,
  type ExpenseEntryMethod,
  type ExpenseErrorType,
} from '@/lib/analytics';

import type { ExpenseRequest } from '@/features/expense/services/expenseApi';

type ExpenseTrackingSession = {
  startedAt: number;
  entryMethod: ExpenseEntryMethod;
};

// 등록 화면과 검토 화면이 다른 라우트라 한 번의 등록 흐름을 모듈에서 이어 간다
let session: ExpenseTrackingSession | null = null;

export function startExpenseTracking(entryMethod: ExpenseEntryMethod) {
  session = { startedAt: Date.now(), entryMethod };
  trackEvent('start_expense', { entry_method: entryMethod });
}

export function markReceiptApplied() {
  if (session?.entryMethod === 'manual') session.entryMethod = 'receipt';
}

export function completeExpenseTracking(
  splitType: ExpenseRequest['splitType'],
) {
  if (!session) return;

  trackEvent('complete_expense', {
    entry_method: session.entryMethod,
    split_method: splitType === 'BY_ITEM' ? 'itemized' : 'equal',
    elapsed_sec: toElapsedSec(session.startedAt),
  });
  session = null;
}

export function toExpenseErrorType(error: unknown): ExpenseErrorType {
  const status = parseApiError(error)?.status;
  if (!status) return 'network';
  if (status >= 500) return 'server';
  if (status >= 400) return 'validation';
  return 'unknown';
}

export function failExpenseTracking(error: unknown) {
  if (!session) return;

  trackEvent('fail_expense', {
    entry_method: session.entryMethod,
    error_type: toExpenseErrorType(error),
  });
}

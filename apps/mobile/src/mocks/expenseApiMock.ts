import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import {
  calculateEqualShares,
  parseDecimal,
} from '@/features/expense/creation/expenseCalculation';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';
import type {
  EditLock,
  ExpenseDetail,
  ExpenseSummary,
} from '@/features/expense/expenseSchema';
import { apiClient } from '@/lib/api';
import { parseRequestBody, toApiError, toResponse } from '@/mocks/mockHttp';

function formatIsoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return formatIsoDate(date);
}

// 여행 목(tripApiMock)의 'trip-ongoing' 참여자와 같은 ID를 쓴다.
// 1: 관리자(나), 2: 회원, 3: 게스트, 4: 나간 회원, 5: 탈퇴 회원, 6: 회원
const MOCK_EXPENSE_TRIP_ID = 'trip-ongoing';
const member = (index: number) => `${MOCK_EXPENSE_TRIP_ID}-member-${index}`;

const baseDetail: Pick<
  ExpenseDetail,
  'tripId' | 'splitType' | 'settlementId' | 'isEditLocked' | 'items'
> = {
  tripId: MOCK_EXPENSE_TRIP_ID,
  splitType: 'EQUAL',
  settlementId: null,
  isEditLocked: false,
  items: [],
};

export const MOCK_AUTO_EXPENSE: ExpenseDetail = {
  ...baseDetail,
  expenseId: 'expense-auto-usd',
  name: '편의점 음료수',
  paidDate: addDays(0),
  currency: 'USD',
  amount: '28.00',
  payerTripMemberId: member(1),
  createdByTripMemberId: member(2),
  paymentMethod: 'CARD',
  originalAmount: '28.00',
  discountAmount: '0.00',
  exchangeRate: '1500.00',
  exchangeRateSource: 'AUTO',
  exchangeRateProvider: 'ECB',
  exchangeRateBaseDate: addDays(-1),
  amountKrw: '42000.00',
  shares: [
    { tripMemberId: member(1), amount: '14.00', amountKrw: '21000.00' },
    { tripMemberId: member(2), amount: '14.00', amountKrw: '21000.00' },
  ],
};

export const MOCK_MANUAL_EXPENSE: ExpenseDetail = {
  ...baseDetail,
  expenseId: 'expense-manual-usd',
  name: '택시',
  paidDate: addDays(-1),
  currency: 'USD',
  amount: '28.00',
  payerTripMemberId: member(1),
  createdByTripMemberId: member(1),
  paymentMethod: 'CASH',
  originalAmount: '30.00',
  discountAmount: '2.00',
  exchangeRate: '1400.00',
  exchangeRateSource: 'MANUAL',
  exchangeRateProvider: null,
  exchangeRateBaseDate: null,
  amountKrw: '39200.00',
  shares: [
    { tripMemberId: member(1), amount: '9.34', amountKrw: '13076.00' },
    { tripMemberId: member(3), amount: '9.33', amountKrw: '13062.00' },
    { tripMemberId: member(4), amount: '9.33', amountKrw: '13062.00' },
  ],
};

export const MOCK_KRW_EXPENSE: ExpenseDetail = {
  ...baseDetail,
  expenseId: 'expense-krw',
  name: '김밥',
  paidDate: addDays(-1),
  currency: 'KRW',
  amount: '12000.00',
  payerTripMemberId: member(6),
  createdByTripMemberId: member(6),
  paymentMethod: 'TRAVEL_CARD',
  originalAmount: '12000.00',
  discountAmount: '0.00',
  exchangeRate: '1.00',
  exchangeRateSource: 'MANUAL',
  exchangeRateProvider: null,
  exchangeRateBaseDate: null,
  amountKrw: '12000.00',
  shares: [
    { tripMemberId: member(1), amount: '4000.00', amountKrw: '4000.00' },
    { tripMemberId: member(5), amount: '4000.00', amountKrw: '4000.00' },
    { tripMemberId: member(6), amount: '4000.00', amountKrw: '4000.00' },
  ],
};

// 잠금 획득이 409 EXPENSE_EDIT_LOCKED
const MOCK_LOCKED_EXPENSE: ExpenseDetail = {
  ...MOCK_KRW_EXPENSE,
  expenseId: 'expense-locked',
  name: '카페',
  paidDate: addDays(-2),
  isEditLocked: true,
};

// 잠금 획득이 409 EXPENSE_SETTLEMENT_LOCKED
const MOCK_SETTLED_EXPENSE: ExpenseDetail = {
  ...MOCK_AUTO_EXPENSE,
  expenseId: 'expense-settled',
  name: '숙소',
  paidDate: addDays(-2),
  settlementId: 'settlement-1',
};

export const MOCK_EDIT_LOCK: EditLock = {
  lockToken: '3f1c2a4e-5b6d-4e7f-8a9b-0c1d2e3f4a5b',
  expiresAt: '2026-11-30T03:05:00Z',
};

export const MOCK_EDIT_LOCK_CONFLICTS = {
  editLocked: {
    code: 'EXPENSE_EDIT_LOCKED',
    message: '다른 참여자가 수정 중인 지출입니다.',
  },
  settlementLocked: {
    code: 'EXPENSE_SETTLEMENT_LOCKED',
    message: '정산에 포함된 지출은 수정할 수 없습니다.',
  },
  lockInvalid: {
    code: 'EXPENSE_EDIT_LOCK_INVALID',
    message: '수정 잠금이 유효하지 않습니다.',
  },
} as const;

const EDIT_LOCK_DURATION_MS = 5 * 60 * 1000;
const EDIT_LOCK_EXTEND_MS = 2 * 60 * 1000;

const mockExpenses: ExpenseDetail[] = [
  MOCK_AUTO_EXPENSE,
  MOCK_MANUAL_EXPENSE,
  MOCK_KRW_EXPENSE,
  MOCK_LOCKED_EXPENSE,
  MOCK_SETTLED_EXPENSE,
].map((expense) => ({ ...expense }));

const mockLocks = new Map<string, { lockToken: string; expiresAt: number }>();

function createMockUuid() {
  const hex = () => Math.floor(Math.random() * 16).toString(16);
  const part = (length: number) => Array.from({ length }, hex).join('');
  return `${part(8)}-${part(4)}-4${part(3)}-a${part(3)}-${part(12)}`;
}

function getValidLock(expenseId: string) {
  const lock = mockLocks.get(expenseId);
  if (!lock) return null;
  if (lock.expiresAt <= Date.now()) {
    mockLocks.delete(expenseId);
    return null;
  }
  return lock;
}

function toSummary(expense: ExpenseDetail): ExpenseSummary {
  return {
    expenseId: expense.expenseId,
    name: expense.name,
    paidDate: expense.paidDate,
    currency: expense.currency,
    amount: expense.amount,
    payerTripMemberId: expense.payerTripMemberId,
    settlementId: expense.settlementId,
    isEditLocked:
      expense.isEditLocked || getValidLock(expense.expenseId) !== null,
  };
}

function toDetail(expense: ExpenseDetail): ExpenseDetail {
  return { ...expense, ...toSummary(expense) };
}

function compareExpenses(a: ExpenseDetail, b: ExpenseDetail) {
  if (a.paidDate !== b.paidDate) return a.paidDate < b.paidDate ? 1 : -1;
  return a.expenseId < b.expenseId ? 1 : -1;
}

type ListParams = {
  fromDate?: string;
  toDate?: string;
  page?: number;
  size?: number;
};

function handleListExpenses(
  config: InternalAxiosRequestConfig,
  tripId: string,
) {
  const {
    fromDate,
    toDate,
    page = 0,
    size = 20,
  } = (config.params as ListParams | undefined) ?? {};
  const filtered = mockExpenses
    .filter((expense) => expense.tripId === tripId)
    .filter((expense) => !fromDate || expense.paidDate >= fromDate)
    .filter((expense) => !toDate || expense.paidDate <= toDate)
    .sort(compareExpenses);
  const start = page * size;
  return toResponse(config, {
    data: filtered.slice(start, start + size).map(toSummary),
    page: {
      page,
      size,
      totalElements: filtered.length,
      hasNext: start + size < filtered.length,
    },
  });
}

function throwLockInvalid(config: InternalAxiosRequestConfig): never {
  const { code, message } = MOCK_EDIT_LOCK_CONFLICTS.lockInvalid;
  throw toApiError(config, 409, code, message);
}

function getLockToken(config: InternalAxiosRequestConfig) {
  const token: unknown = config.headers?.['X-Lock-Token'];
  return typeof token === 'string' ? token : null;
}

function handleAcquireLock(
  config: InternalAxiosRequestConfig,
  expense: ExpenseDetail,
) {
  if (expense.settlementId) {
    const { code, message } = MOCK_EDIT_LOCK_CONFLICTS.settlementLocked;
    throw toApiError(config, 409, code, message);
  }
  // 본인 잠금이어도 유효한 잠금이 있으면 409다.
  if (expense.isEditLocked || getValidLock(expense.expenseId)) {
    const { code, message } = MOCK_EDIT_LOCK_CONFLICTS.editLocked;
    throw toApiError(config, 409, code, message);
  }
  const lock = {
    lockToken: createMockUuid(),
    expiresAt: Date.now() + EDIT_LOCK_DURATION_MS,
  };
  mockLocks.set(expense.expenseId, lock);
  const data: EditLock = {
    lockToken: lock.lockToken,
    expiresAt: new Date(lock.expiresAt).toISOString(),
  };
  return toResponse(config, { data }, 201);
}

function handleExtendLock(
  config: InternalAxiosRequestConfig,
  expense: ExpenseDetail,
) {
  const lock = getValidLock(expense.expenseId);
  if (!lock || lock.lockToken !== getLockToken(config))
    throwLockInvalid(config);
  lock.expiresAt += EDIT_LOCK_EXTEND_MS;
  return toResponse(config, {
    data: { expiresAt: new Date(lock.expiresAt).toISOString() },
  });
}

function handleReleaseLock(
  config: InternalAxiosRequestConfig,
  expense: ExpenseDetail,
) {
  if (mockLocks.get(expense.expenseId)?.lockToken === getLockToken(config)) {
    mockLocks.delete(expense.expenseId);
  }
  return toResponse(config, null, 204);
}

function handleUpdateExpense(
  config: InternalAxiosRequestConfig,
  expense: ExpenseDetail,
) {
  const lock = getValidLock(expense.expenseId);
  if (!lock || lock.lockToken !== getLockToken(config))
    throwLockInvalid(config);
  if (expense.settlementId) {
    const { code, message } = MOCK_EDIT_LOCK_CONFLICTS.settlementLocked;
    throw toApiError(config, 409, code, message);
  }

  const request = parseRequestBody<ExpenseRequest>(config.data);
  const original = parseDecimal(request.originalAmount) ?? 0n;
  const discount = parseDecimal(request.discountAmount) ?? 0n;
  const rate = parseDecimal(request.exchangeRate) ?? 0n;
  const shares = calculateEqualShares(
    original,
    discount,
    rate,
    request.currency,
    request.tripMemberIds,
  );
  const amountKrw = ((original - discount) * rate + 5000n) / 10000n;
  const amount = original - discount;

  Object.assign(expense, {
    name: request.name,
    paidDate: request.paidDate,
    currency: request.currency,
    amount: `${amount / 100n}.${String(amount % 100n).padStart(2, '0')}`,
    payerTripMemberId: request.payerTripMemberId,
    paymentMethod: request.paymentMethod,
    originalAmount: request.originalAmount,
    discountAmount: request.discountAmount,
    exchangeRate: request.exchangeRate,
    exchangeRateSource: request.exchangeRateSource,
    exchangeRateProvider: request.exchangeRateProvider ?? null,
    exchangeRateBaseDate: request.exchangeRateBaseDate ?? null,
    amountKrw: `${amountKrw}.00`,
    shares: shares.map((share) => ({
      tripMemberId: share.id,
      amount: share.amount,
      amountKrw: `${share.amountKrw}.00`,
    })),
  } satisfies Partial<ExpenseDetail>);
  mockLocks.delete(expense.expenseId);
  return toResponse(config, { data: toDetail(expense) });
}

function handleDeleteExpense(
  config: InternalAxiosRequestConfig,
  expense: ExpenseDetail,
) {
  if (expense.settlementId) {
    const { code, message } = MOCK_EDIT_LOCK_CONFLICTS.settlementLocked;
    throw toApiError(config, 409, code, message);
  }
  // 삭제는 잠금 토큰을 받지 않아, 본인 잠금이어도 409다.
  if (expense.isEditLocked || getValidLock(expense.expenseId)) {
    const { code, message } = MOCK_EDIT_LOCK_CONFLICTS.editLocked;
    throw toApiError(config, 409, code, message);
  }
  mockExpenses.splice(mockExpenses.indexOf(expense), 1);
  return toResponse(config, null, 204);
}

const expenseListPathPattern = /^\/api\/v1\/trips\/([^/]+)\/expenses$/;
const expenseDetailPathPattern =
  /^\/api\/v1\/trips\/([^/]+)\/expenses\/([^/]+)$/;
const editLockPathPattern =
  /^\/api\/v1\/trips\/([^/]+)\/expenses\/([^/]+)\/edit-lock$/;

function findExpense(
  config: InternalAxiosRequestConfig,
  tripId: string,
  expenseId: string,
) {
  const expense = mockExpenses.find(
    (item) => item.tripId === tripId && item.expenseId === expenseId,
  );
  if (!expense) {
    throw toApiError(
      config,
      404,
      'COMMON_NOT_FOUND',
      '지출을 찾을 수 없습니다.',
    );
  }
  return expense;
}

const expenseMockAdapter: AxiosAdapter = async (config) => {
  const url = config.url ?? '';
  const method = config.method?.toLowerCase();

  const lockMatch = url.match(editLockPathPattern);
  if (lockMatch?.[1] && lockMatch[2]) {
    const expense = findExpense(
      config,
      decodeURIComponent(lockMatch[1]),
      decodeURIComponent(lockMatch[2]),
    );
    if (method === 'post') return handleAcquireLock(config, expense);
    if (method === 'patch') return handleExtendLock(config, expense);
    return handleReleaseLock(config, expense);
  }

  const detailMatch = url.match(expenseDetailPathPattern);
  if (detailMatch?.[1] && detailMatch[2]) {
    const expense = findExpense(
      config,
      decodeURIComponent(detailMatch[1]),
      decodeURIComponent(detailMatch[2]),
    );
    if (method === 'put') return handleUpdateExpense(config, expense);
    if (method === 'delete') return handleDeleteExpense(config, expense);
    return toResponse(config, { data: toDetail(expense) });
  }

  const listMatch = url.match(expenseListPathPattern);
  return handleListExpenses(config, decodeURIComponent(listMatch?.[1] ?? ''));
};

function isExpenseRequest(config: InternalAxiosRequestConfig) {
  const url = config.url ?? '';
  const method = config.method?.toLowerCase() ?? '';

  if (editLockPathPattern.test(url)) {
    return ['post', 'patch', 'delete'].includes(method);
  }
  if (expenseDetailPathPattern.test(url)) {
    return method === 'get' || method === 'put' || method === 'delete';
  }
  return expenseListPathPattern.test(url) && method === 'get';
}

let isEnabled = false;

export function enableExpenseApiMocking() {
  if (isEnabled) return;

  apiClient.interceptors.request.use((config) => {
    if (isExpenseRequest(config)) {
      config.adapter = expenseMockAdapter;
    }
    return config;
  });
  isEnabled = true;
}

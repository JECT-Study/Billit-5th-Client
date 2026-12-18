import type { InternalAxiosRequestConfig } from 'axios';

import {
  isExpenseUpdateApplied,
  submitExpenseUpdate,
} from './expenseUpdateSubmission';
import {
  EDIT_LOCK_EXPIRED_MESSAGE,
  EXPENSE_SETTLEMENT_LOCKED_MESSAGE,
} from '@/features/expense/edit/editLock';
import {
  getExpense,
  updateExpense,
  type ExpenseRequest,
} from '@/features/expense/services/expenseApi';
import { reportError } from '@/lib/sentry';
import { MOCK_AUTO_EXPENSE } from '@/mocks/expenseApiMock';
import { toApiError, toNetworkError } from '@/mocks/mockHttp';

jest.mock('@/features/expense/services/expenseApi', () => ({
  getExpense: jest.fn(),
  updateExpense: jest.fn(),
}));

jest.mock('@/lib/sentry', () => ({ reportError: jest.fn() }));

const config = { headers: {} } as InternalAxiosRequestConfig;
const request: ExpenseRequest = {
  name: MOCK_AUTO_EXPENSE.name,
  splitType: 'EQUAL',
  currency: MOCK_AUTO_EXPENSE.currency,
  paidDate: MOCK_AUTO_EXPENSE.paidDate,
  paymentMethod: MOCK_AUTO_EXPENSE.paymentMethod,
  payerTripMemberId: MOCK_AUTO_EXPENSE.payerTripMemberId,
  amount: MOCK_AUTO_EXPENSE.amount,
  discountAmount: MOCK_AUTO_EXPENSE.discountAmount,
  exchangeRate: MOCK_AUTO_EXPENSE.exchangeRate,
  exchangeRateSource: 'AUTO',
  exchangeRateProvider: 'ECB',
  exchangeRateBaseDate: MOCK_AUTO_EXPENSE.exchangeRateBaseDate ?? '',
  tripMemberIds: MOCK_AUTO_EXPENSE.shares
    .map((share) => share.tripMemberId)
    .reverse(),
};
const options = {
  tripId: '1',
  expenseId: '501',
  lockToken: 'token',
  request,
  isLockValid: () => true,
};

afterEach(() => jest.resetAllMocks());

describe('isExpenseUpdateApplied', () => {
  it('보낸 내용과 같으면 반영된 것으로 본다(정산 대상 순서는 상관없음)', () => {
    expect(isExpenseUpdateApplied(MOCK_AUTO_EXPENSE, request)).toBe(true);
  });

  it('한 필드라도 다르면 반영되지 않은 것으로 본다', () => {
    expect(
      isExpenseUpdateApplied(MOCK_AUTO_EXPENSE, { ...request, name: '택시' }),
    ).toBe(false);
    expect(
      isExpenseUpdateApplied(MOCK_AUTO_EXPENSE, {
        ...request,
        tripMemberIds: ['x'],
      }),
    ).toBe(false);
    expect(
      isExpenseUpdateApplied(
        { ...MOCK_AUTO_EXPENSE, exchangeRateBaseDate: '2000-01-01' },
        request,
      ),
    ).toBe(false);
  });

  describe('품목별 지출', () => {
    const item = {
      expenseItemId: '701',
      name: '맥주',
      amount: '20.00',
      discountAmount: '2.00',
      sortOrder: 0,
      tripMemberIds: ['201', '202'],
    };
    const byItemExpense = {
      ...MOCK_AUTO_EXPENSE,
      splitType: 'BY_ITEM' as const,
      items: [
        item,
        {
          ...item,
          expenseItemId: '702',
          name: '기타',
          amount: '10.00',
          discountAmount: '0.00',
          sortOrder: 1,
          tripMemberIds: ['201'],
        },
      ],
    };
    const byItemRequest: Extract<ExpenseRequest, { splitType: 'BY_ITEM' }> = {
      ...request,
      splitType: 'BY_ITEM',
      tripMemberIds: undefined,
      items: [
        {
          name: '맥주',
          amount: '20.00',
          discountAmount: '2.00',
          tripMemberIds: ['202', '201'],
        },
        {
          name: '기타',
          amount: '10.00',
          discountAmount: '0.00',
          tripMemberIds: ['201'],
        },
      ],
    };

    it('품목이 같은 순서로 저장됐으면 반영된 것으로 본다(부담자 순서는 상관없음)', () => {
      expect(isExpenseUpdateApplied(byItemExpense, byItemRequest)).toBe(true);
    });

    it('품목 개수, 순서, 금액, 부담자가 다르면 반영되지 않은 것으로 본다', () => {
      const [first, second] = byItemRequest.items;
      for (const items of [
        [first],
        [second, first],
        [{ ...first, discountAmount: '0.00' }, second],
        [first, { ...second, tripMemberIds: ['202'] }],
      ]) {
        expect(
          isExpenseUpdateApplied(byItemExpense, { ...byItemRequest, items }),
        ).toBe(false);
      }
    });

    it('분배 방식이 다르면 반영되지 않은 것으로 본다', () => {
      expect(isExpenseUpdateApplied(MOCK_AUTO_EXPENSE, byItemRequest)).toBe(
        false,
      );
    });
  });
});

describe('submitExpenseUpdate', () => {
  it('성공하면 저장됨을 돌려주고 다시 조회하지 않는다', async () => {
    jest.mocked(updateExpense).mockResolvedValue(MOCK_AUTO_EXPENSE);
    await expect(submitExpenseUpdate(options)).resolves.toEqual({
      status: 'saved',
      isConfirmedByRefetch: false,
    });
    expect(updateExpense).toHaveBeenCalledWith('1', '501', request, 'token');
    expect(getExpense).not.toHaveBeenCalled();
  });

  it('4xx는 다시 조회하지 않고 안내 문구와 함께 거절한다', async () => {
    jest
      .mocked(updateExpense)
      .mockRejectedValue(
        toApiError(config, 409, 'EXPENSE_SETTLEMENT_LOCKED', '정산 중'),
      );
    await expect(submitExpenseUpdate(options)).resolves.toEqual({
      status: 'rejected',
      message: EXPENSE_SETTLEMENT_LOCKED_MESSAGE,
    });
    expect(getExpense).not.toHaveBeenCalled();
  });

  it('응답을 받지 못했지만 다시 조회해 반영됐으면 저장됨으로 처리한다', async () => {
    jest.mocked(updateExpense).mockRejectedValue(toNetworkError(config));
    jest.mocked(getExpense).mockResolvedValue(MOCK_AUTO_EXPENSE);
    await expect(submitExpenseUpdate(options)).resolves.toEqual({
      status: 'saved',
      isConfirmedByRefetch: true,
    });
  });

  it('5xx 뒤 반영되지 않았고 잠금이 유효하면 다시 시도할 수 있다', async () => {
    jest
      .mocked(updateExpense)
      .mockRejectedValue(toApiError(config, 500, 'COMMON', '오류'));
    jest
      .mocked(getExpense)
      .mockResolvedValue({ ...MOCK_AUTO_EXPENSE, name: '이전 이름' });
    await expect(submitExpenseUpdate(options)).resolves.toEqual({
      status: 'uncertain',
    });
  });

  it('저장 실패와 다시 조회 실패를 각각 보고한다', async () => {
    const updateError = toNetworkError(config);
    const refetchError = toApiError(config, 500, 'COMMON', '오류');
    jest.mocked(updateExpense).mockRejectedValue(updateError);
    jest.mocked(getExpense).mockRejectedValue(refetchError);
    await submitExpenseUpdate(options);
    expect(jest.mocked(reportError).mock.calls).toEqual([
      [updateError],
      [refetchError],
    ]);
  });

  it('다시 조회도 실패하고 잠금이 만료됐으면 만료 안내로 거절한다', async () => {
    jest.mocked(updateExpense).mockRejectedValue(toNetworkError(config));
    jest.mocked(getExpense).mockRejectedValue(toNetworkError(config));
    await expect(
      submitExpenseUpdate({ ...options, isLockValid: () => false }),
    ).resolves.toEqual({
      status: 'rejected',
      message: EDIT_LOCK_EXPIRED_MESSAGE,
    });
  });
});

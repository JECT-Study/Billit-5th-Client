import { createExpenseSubmission } from './expenseSubmission';
import {
  createExpense,
  type ExpenseRequest,
} from '@/features/expense/services/expenseApi';
import { registerManualExchangeRate } from '@/features/exchangeRate/services/exchangeRateApi';
import { parseApiError } from '@/lib/apiError';

jest.mock('@/features/expense/services/expenseApi', () => ({
  createExpense: jest.fn(),
}));
jest.mock('@/features/exchangeRate/services/exchangeRateApi', () => ({
  registerManualExchangeRate: jest.fn(),
}));
jest.mock('@/lib/apiError', () => ({ parseApiError: jest.fn() }));
const request: ExpenseRequest = {
  name: '식사',
  splitType: 'EQUAL',
  currency: 'JPY',
  paidDate: '2026-11-05',
  paymentMethod: 'CASH',
  payerTripMemberId: '1',
  amount: '100.00',
  discountAmount: '0.00',
  exchangeRate: '9.00',
  exchangeRateSource: 'MANUAL',
  tripMemberIds: ['1'],
};

beforeEach(() => {
  jest.resetAllMocks();
});

it('두 번 응답이 없으면 지출 저장을 중단하고 같은 키로 다시 시도할 수 있다', async () => {
  jest
    .mocked(createExpense)
    .mockRejectedValueOnce(new Error('network'))
    .mockRejectedValueOnce(new Error('network'))
    .mockResolvedValue({ expenseId: '10' });
  const onSaved = jest.fn();
  const submission = createExpenseSubmission(
    '123',
    request,
    'same-key',
    onSaved,
  );
  await expect(submission.submit()).rejects.toThrow('network');
  expect(registerManualExchangeRate).not.toHaveBeenCalled();
  await submission.submit();
  expect(createExpense).toHaveBeenCalledTimes(3);
  expect(createExpense).toHaveBeenNthCalledWith(1, '123', request, 'same-key');
  expect(createExpense).toHaveBeenNthCalledWith(2, '123', request, 'same-key');
  expect(createExpense).toHaveBeenNthCalledWith(3, '123', request, 'same-key');
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(registerManualExchangeRate).not.toHaveBeenCalled();
});

it('응답이 없으면 같은 키로 자동 재시도한다', async () => {
  jest
    .mocked(createExpense)
    .mockRejectedValueOnce(new Error('timeout'))
    .mockResolvedValueOnce({ expenseId: '10' });
  const onSaved = jest.fn();
  const submission = createExpenseSubmission(
    '123',
    request,
    'same-key',
    onSaved,
  );
  await submission.submit();
  expect(createExpense).toHaveBeenCalledTimes(2);
  expect(createExpense).toHaveBeenNthCalledWith(1, '123', request, 'same-key');
  expect(createExpense).toHaveBeenNthCalledWith(2, '123', request, 'same-key');
  expect(onSaved).toHaveBeenCalledTimes(1);
  expect(registerManualExchangeRate).not.toHaveBeenCalled();
});

it('4xx 응답은 재시도하지 않고 오류를 전달한다', async () => {
  const rejected = new Error('bad request');
  jest.mocked(createExpense).mockRejectedValue(rejected);
  jest.mocked(parseApiError).mockReturnValue({
    status: 400,
    code: 'COMMON_INVALID_REQUEST',
    message: '입력을 확인해주세요.',
    errors: null,
  });
  const submission = createExpenseSubmission(
    '123',
    request,
    'same-key',
    jest.fn(),
  );
  await expect(submission.submit()).rejects.toBe(rejected);
  expect(createExpense).toHaveBeenCalledTimes(1);
  expect(registerManualExchangeRate).not.toHaveBeenCalled();
});

it('자동 재시도에서 4xx를 받으면 오류를 전달한다', async () => {
  const timeout = new Error('timeout');
  const rejected = new Error('bad request');
  jest
    .mocked(createExpense)
    .mockRejectedValueOnce(timeout)
    .mockRejectedValueOnce(rejected);
  jest.mocked(parseApiError).mockImplementation((error) =>
    error === rejected
      ? {
          status: 400,
          code: 'COMMON_INVALID_REQUEST',
          message: '입력을 확인해주세요.',
          errors: null,
        }
      : null,
  );
  const submission = createExpenseSubmission(
    '123',
    request,
    'same-key',
    jest.fn(),
  );
  await expect(submission.submit()).rejects.toBe(rejected);
  expect(createExpense).toHaveBeenCalledTimes(2);
  expect(registerManualExchangeRate).not.toHaveBeenCalled();
});

it.each(['CASH', 'TRAVEL_CARD'] as const)(
  '%s 직접 입력 환율은 지출과 함께 한 번만 저장한다',
  async (paymentMethod) => {
    jest.mocked(createExpense).mockResolvedValue({ expenseId: '10' });
    const onSaved = jest.fn();
    const submission = createExpenseSubmission(
      '123',
      { ...request, paymentMethod },
      'same-key',
      onSaved,
    );
    await submission.submit();
    await submission.submit();
    expect(createExpense).toHaveBeenCalledTimes(1);
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(registerManualExchangeRate).not.toHaveBeenCalled();
  },
);

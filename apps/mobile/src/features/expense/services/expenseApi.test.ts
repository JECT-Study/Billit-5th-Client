import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import {
  acquireExpenseEditLock,
  createExpense,
  deleteExpense,
  extendExpenseEditLock,
  getExpense,
  getExpenses,
  releaseExpenseEditLock,
  updateExpense,
  type ExpenseRequest,
} from './expenseApi';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';
import { MOCK_AUTO_EXPENSE, MOCK_EDIT_LOCK } from '@/mocks/expenseApiMock';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn(), setToken: jest.fn() },
}));
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
beforeEach(() =>
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token'),
);

it('지출 생성 요청에 동일한 멱등성 키와 입력을 전달한다', async () => {
  const input: ExpenseRequest = {
    name: '식사',
    splitType: 'EQUAL',
    currency: 'KRW',
    paidDate: '2026-11-05',
    paymentMethod: 'CARD',
    payerTripMemberId: '201',
    originalAmount: '12000.00',
    discountAmount: '0.00',
    exchangeRate: '1.00',
    exchangeRateSource: 'MANUAL',
    tripMemberIds: ['201', '202'],
  };
  const key = '8b2e4c1a-3f5d-4a6b-9c7e-1d2f3a4b5c6d';
  server.use(
    http.post(
      `${apiBaseUrl}/api/v1/trips/123/expenses`,
      async ({ request }) => {
        expect(request.headers.get('Idempotency-Key')).toBe(key);
        expect(await request.json()).toEqual(input);
        return HttpResponse.json(
          { data: { expenseId: '501' } },
          { status: 201 },
        );
      },
    ),
  );
  await expect(createExpense('123', input, key)).resolves.toEqual({
    expenseId: '501',
  });
  await expect(createExpense('123', input, key)).resolves.toEqual({
    expenseId: '501',
  });
});

it('자동 환율의 제공 기관과 기준일을 지출 생성 요청에 전송한다', async () => {
  const input: ExpenseRequest = {
    name: '식사',
    splitType: 'EQUAL',
    currency: 'USD',
    paidDate: '2026-11-05',
    paymentMethod: 'CARD',
    payerTripMemberId: '201',
    originalAmount: '12.00',
    discountAmount: '0.00',
    exchangeRate: '1380.55',
    exchangeRateSource: 'AUTO',
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-04',
    tripMemberIds: ['201', '202'],
  };
  server.use(
    http.post(
      `${apiBaseUrl}/api/v1/trips/123/expenses`,
      async ({ request }) => {
        expect(await request.json()).toEqual(input);
        return HttpResponse.json(
          { data: { expenseId: '501' } },
          { status: 201 },
        );
      },
    ),
  );
  await expect(
    createExpense('123', input, '8b2e4c1a-3f5d-4a6b-9c7e-1d2f3a4b5c6d'),
  ).resolves.toEqual({ expenseId: '501' });
});

const expensesUrl = `${apiBaseUrl}/api/v1/trips/123/expenses`;
const lockUrl = `${expensesUrl}/501/edit-lock`;
const lockToken = MOCK_EDIT_LOCK.lockToken;
const summary = {
  expenseId: '501',
  name: '편의점 음료수',
  paidDate: '2026-11-12',
  currency: 'USD',
  amount: '28.00',
  payerTripMemberId: '201',
  settlementId: null,
  isEditLocked: false,
};

describe('getExpenses', () => {
  it('날짜 조건과 페이지를 쿼리로 보내고 목록과 page를 돌려준다', async () => {
    server.use(
      http.get(expensesUrl, ({ request }) => {
        const params = new URL(request.url).searchParams;
        expect(Object.fromEntries(params)).toEqual({
          fromDate: '2026-10-18',
          toDate: '2026-10-20',
          page: '1',
          size: '20',
        });
        return HttpResponse.json({
          data: [summary],
          page: { page: 1, size: 20, totalElements: 21, hasNext: false },
        });
      }),
    );
    await expect(
      getExpenses('123', {
        fromDate: '2026-10-18',
        toDate: '2026-10-20',
        page: 1,
      }),
    ).resolves.toEqual({
      data: [summary],
      page: { page: 1, size: 20, totalElements: 21, hasNext: false },
    });
  });

  it('전체 조회는 날짜 조건을 보내지 않는다', async () => {
    server.use(
      http.get(expensesUrl, ({ request }) => {
        const params = new URL(request.url).searchParams;
        expect(params.has('fromDate')).toBe(false);
        expect(params.has('toDate')).toBe(false);
        expect(params.get('page')).toBe('0');
        return HttpResponse.json({
          data: [],
          page: { page: 0, size: 20, totalElements: 0, hasNext: false },
        });
      }),
    );
    await expect(getExpenses('123')).resolves.toMatchObject({ data: [] });
  });
});

it('getExpense는 지출 상세를 읽는다', async () => {
  server.use(
    http.get(`${expensesUrl}/501`, () =>
      HttpResponse.json({ data: MOCK_AUTO_EXPENSE }),
    ),
  );
  await expect(getExpense('123', '501')).resolves.toEqual(MOCK_AUTO_EXPENSE);
});

describe('수정 잠금', () => {
  it('acquireExpenseEditLock은 잠금 토큰과 만료 시각을 돌려준다', async () => {
    server.use(
      http.post(lockUrl, () =>
        HttpResponse.json({ data: MOCK_EDIT_LOCK }, { status: 201 }),
      ),
    );
    await expect(acquireExpenseEditLock('123', '501')).resolves.toEqual(
      MOCK_EDIT_LOCK,
    );
  });

  it('acquireExpenseEditLock은 409를 그대로 던진다', async () => {
    server.use(
      http.post(lockUrl, () =>
        HttpResponse.json(
          { code: 'EXPENSE_EDIT_LOCKED', message: '수정 중' },
          { status: 409 },
        ),
      ),
    );
    await expect(acquireExpenseEditLock('123', '501')).rejects.toMatchObject({
      response: { status: 409, data: { code: 'EXPENSE_EDIT_LOCKED' } },
    });
  });

  it('extendExpenseEditLock은 X-Lock-Token을 보내고 새 만료 시각을 돌려준다', async () => {
    server.use(
      http.patch(lockUrl, ({ request }) => {
        expect(request.headers.get('X-Lock-Token')).toBe(lockToken);
        return HttpResponse.json({
          data: { expiresAt: '2026-11-30T03:07:00Z' },
        });
      }),
    );
    await expect(
      extendExpenseEditLock('123', '501', lockToken),
    ).resolves.toEqual({ expiresAt: '2026-11-30T03:07:00Z' });
  });

  it('releaseExpenseEditLock은 X-Lock-Token을 보내고 204를 받는다', async () => {
    const handler = jest.fn();
    server.use(
      http.delete(lockUrl, ({ request }) => {
        handler(request.headers.get('X-Lock-Token'));
        return new HttpResponse(null, { status: 204 });
      }),
    );
    await expect(
      releaseExpenseEditLock('123', '501', lockToken),
    ).resolves.toBeUndefined();
    expect(handler).toHaveBeenCalledWith(lockToken);
  });
});

it('updateExpense는 X-Lock-Token과 전체 입력을 PUT으로 보내고 Idempotency-Key는 쓰지 않는다', async () => {
  const input: ExpenseRequest = {
    name: '편의점 음료수',
    splitType: 'EQUAL',
    currency: 'USD',
    paidDate: '2026-11-12',
    paymentMethod: 'CARD',
    payerTripMemberId: '201',
    originalAmount: '28.00',
    discountAmount: '0.00',
    exchangeRate: '1500.00',
    exchangeRateSource: 'AUTO',
    tripMemberIds: ['201', '202'],
    exchangeRateProvider: 'ECB',
    exchangeRateBaseDate: '2026-11-11',
  };
  server.use(
    http.put(`${expensesUrl}/501`, async ({ request }) => {
      expect(request.headers.get('X-Lock-Token')).toBe(lockToken);
      expect(request.headers.has('Idempotency-Key')).toBe(false);
      expect(await request.json()).toEqual(input);
      return HttpResponse.json({ data: MOCK_AUTO_EXPENSE });
    }),
  );
  await expect(updateExpense('123', '501', input, lockToken)).resolves.toEqual(
    MOCK_AUTO_EXPENSE,
  );
});

it('deleteExpense는 잠금 토큰 없이 DELETE를 보내고 204를 받는다', async () => {
  const handler = jest.fn();
  server.use(
    http.delete(`${expensesUrl}/501`, ({ request }) => {
      handler(request.headers.has('X-Lock-Token'));
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await expect(deleteExpense('123', '501')).resolves.toBeUndefined();
  expect(handler).toHaveBeenCalledWith(false);
});

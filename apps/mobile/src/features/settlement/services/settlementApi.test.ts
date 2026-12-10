import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import {
  cancelPreparation,
  confirmSettlement,
  extendPreparation,
  getPreparation,
  getSettlementDetail,
  previewSettlement,
  startPreparation,
} from './settlementApi';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';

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

const base = `${apiBaseUrl}/api/v1/trips/123/settlements`;
const preparation = {
  settlementId: '900',
  expenseIds: ['101'],
  lockToken: '7c1e5b3a-2d4f-4a6b-9c8e-0f1a2b3c4d5e',
  expiresAt: '2026-11-05T03:10:00Z',
};

it('저장한 잠금 토큰으로 준비를 복원한다', async () => {
  const view = {
    settlementId: '900',
    status: 'DRAFT',
    expenseIds: ['101'],
    settlementMethod: 'KRW_UNIFIED',
    expiresAt: preparation.expiresAt,
    createdAt: null,
  };
  server.use(
    http.get(`${base}/900/preparation`, ({ request }) => {
      expect(request.headers.get('X-Lock-Token')).toBe(preparation.lockToken);
      return HttpResponse.json({ data: view });
    }),
  );
  await expect(getPreparation('123', preparation)).resolves.toEqual(view);
});

it('확정 응답을 놓친 뒤 발행된 정산을 조회한다', async () => {
  const detail = {
    settlementId: '900',
    tripId: '123',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    expenseCount: 1,
    createdAt: '2026-11-05T03:04:00Z',
    totals: [{ currency: 'KRW', amount: '12000.00' }],
    tripMemberIds: ['11', '12'],
    transfers: [],
  };
  server.use(
    http.get(`${base}/900`, () => HttpResponse.json({ data: detail })),
  );
  await expect(getSettlementDetail('123', '900')).resolves.toEqual(detail);
});

it.each([
  { selectionMode: 'EXPLICIT' as const, expenseIds: ['101'] },
  {
    selectionMode: 'FILTER' as const,
    filter: { fromDate: '2026-11-05', toDate: '2026-11-07' },
    excludedExpenseIds: ['102'],
  },
])('선택 방식에 맞춰 정산 준비를 요청한다', async (input) => {
  server.use(
    http.post(base, async ({ request }) => {
      expect(await request.json()).toEqual(input);
      return HttpResponse.json(
        {
          data: {
            ...preparation,
            status: 'DRAFT',
            settlementMethod: null,
            createdAt: null,
          },
        },
        { status: 201 },
      );
    }),
  );
  await expect(startPreparation('123', input)).resolves.toEqual(preparation);
});

it('잠금 토큰으로 미리보기와 연장·취소를 요청한다', async () => {
  const verifyToken = (request: Request) =>
    expect(request.headers.get('X-Lock-Token')).toBe(preparation.lockToken);
  const preview = {
    settlementId: '900',
    settlementMethod: 'BY_CURRENCY',
    expenseCount: 1,
    totals: [
      {
        currency: 'USD',
        amount: '20.50',
        amountKrw: '28700.00',
        expenseCount: 1,
      },
    ],
    balances: [
      {
        tripMemberId: '11',
        currency: 'USD',
        paidAmount: '20.50',
        shareAmount: '10.25',
        balance: '10.25',
        expenses: [
          {
            expenseId: '101',
            name: '편의점 음료수',
            paidDate: '2026-11-05',
            currency: 'USD',
            shareAmount: '10.25',
            shareAmountKrw: '14350.00',
            payerTripMemberId: '11',
          },
          {
            expenseId: '102',
            name: '택시',
            paidDate: '2026-11-06',
            currency: 'KRW',
            shareAmount: '0.00',
            shareAmountKrw: '0.00',
            payerTripMemberId: '12',
          },
        ],
      },
    ],
    transfers: [],
  };
  server.use(
    http.post(`${base}/900/previews`, async ({ request }) => {
      verifyToken(request);
      expect(await request.json()).toEqual({ settlementMethod: 'BY_CURRENCY' });
      return HttpResponse.json({ data: preview });
    }),
    http.patch(`${base}/900/preparation-lock`, ({ request }) => {
      verifyToken(request);
      return HttpResponse.json({ data: { expiresAt: preparation.expiresAt } });
    }),
    http.delete(`${base}/900/preparation`, ({ request }) => {
      verifyToken(request);
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await expect(
    previewSettlement('123', preparation, 'BY_CURRENCY'),
  ).resolves.toEqual(preview);
  await expect(extendPreparation('123', preparation)).resolves.toEqual({
    expiresAt: preparation.expiresAt,
  });
  await expect(cancelPreparation('123', preparation)).resolves.toBeUndefined();
});

it('잠금 토큰과 미리본 방식으로 정산을 확정한다', async () => {
  const detail = {
    settlementId: '900',
    tripId: '123',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    expenseCount: 1,
    createdAt: '2026-11-05T03:04:00Z',
    totals: [{ currency: 'KRW', amount: '12000.00' }],
    tripMemberIds: ['11', '12'],
    transfers: [
      {
        transferId: '7001',
        senderTripMemberId: '12',
        receiverTripMemberId: '11',
        currency: 'KRW',
        amount: '6000.00',
        receivedAt: null,
        isReceivable: true,
      },
    ],
  };
  server.use(
    http.post(`${base}/900/confirm`, async ({ request }) => {
      expect(request.headers.get('X-Lock-Token')).toBe(preparation.lockToken);
      expect(await request.json()).toEqual({ settlementMethod: 'KRW_UNIFIED' });
      return HttpResponse.json({ data: detail });
    }),
  );
  await expect(
    confirmSettlement('123', preparation, 'KRW_UNIFIED'),
  ).resolves.toEqual(detail);
});

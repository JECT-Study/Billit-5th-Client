import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';

import {
  createExchangeRate,
  deleteExchangeRate,
  getAllExchangeRates,
  getExchangeRates,
  getReferenceExchangeRate,
} from './exchangeRateApi';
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

it('결제 통화와 날짜로 참고 환율을 조회한다', async () => {
  server.use(
    http.get(`${apiBaseUrl}/api/v1/reference-exchange-rates`, ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get('currency')).toBe('JPY');
      expect(url.searchParams.get('paidDate')).toBe('2026-11-05');
      expect(request.headers.get('Authorization')).toBe('Bearer member-token');
      return HttpResponse.json({
        data: {
          currency: 'JPY',
          rate: '9.12',
          provider: 'ECB',
          baseDate: '2026-11-04',
        },
      });
    }),
  );
  await expect(
    getReferenceExchangeRate('JPY', '2026-11-05'),
  ).resolves.toMatchObject({
    rate: '9.12',
    baseDate: '2026-11-04',
  });
});

const personalRate = {
  exchangeRateId: '5',
  currency: 'JPY',
  rate: '9.12',
  exchangeMethod: 'CASH',
  exchangeDate: '2026-11-05',
  createdAt: '2026-11-05T03:00:00Z',
} as const;

it('통화, 환전 날짜와 페이지 조건으로 내 환율 목록을 조회한다', async () => {
  server.use(
    http.get(`${apiBaseUrl}/api/v1/trips/123/exchange-rates`, ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get('currency')).toBe('JPY');
      expect(url.searchParams.get('exchangeDate')).toBe('2026-11-05');
      expect(url.searchParams.get('page')).toBe('1');
      expect(url.searchParams.get('size')).toBe('20');
      return HttpResponse.json({
        data: [personalRate],
        page: { page: 1, size: 20, totalElements: 21, hasNext: false },
      });
    }),
  );
  await expect(
    getExchangeRates('123', {
      currency: 'JPY',
      exchangeDate: '2026-11-05',
      page: 1,
    }),
  ).resolves.toEqual({
    data: [personalRate],
    page: { page: 1, size: 20, totalElements: 21, hasNext: false },
  });
});

it('환전 날짜와 수단을 포함해 개인 환율을 등록한다', async () => {
  const input = {
    currency: 'JPY',
    rate: '9.12',
    exchangeMethod: 'CASH',
    exchangeDate: '2026-11-05',
  } as const;
  server.use(
    http.post(
      `${apiBaseUrl}/api/v1/trips/123/exchange-rates`,
      async ({ request }) => {
        expect(await request.json()).toEqual(input);
        return HttpResponse.json({ data: personalRate }, { status: 201 });
      },
    ),
  );
  await expect(createExchangeRate('123', input)).resolves.toEqual(personalRate);
});

it('개인 환율을 삭제한다', async () => {
  let isCalled = false;
  server.use(
    http.delete(`${apiBaseUrl}/api/v1/trips/123/exchange-rates/5`, () => {
      isCalled = true;
      return new HttpResponse(null, { status: 204 });
    }),
  );
  await expect(deleteExchangeRate('123', '5')).resolves.toBeUndefined();
  expect(isCalled).toBe(true);
});

it('기본 환율용 내 환율은 마지막 페이지까지 모두 조회한다', async () => {
  const requestedPages: string[] = [];
  server.use(
    http.get(`${apiBaseUrl}/api/v1/trips/123/exchange-rates`, ({ request }) => {
      const url = new URL(request.url);
      const page = Number(url.searchParams.get('page'));
      requestedPages.push(String(page));
      expect(url.searchParams.get('currency')).toBe('JPY');
      expect(url.searchParams.get('size')).toBe('100');
      return HttpResponse.json({
        data: [{ ...personalRate, exchangeRateId: String(page + 1) }],
        page: { page, size: 100, totalElements: 3, hasNext: page < 2 },
      });
    }),
  );
  const records = await getAllExchangeRates('123', 'JPY');
  expect(requestedPages).toEqual(['0', '1', '2']);
  expect(records.map((record) => record.exchangeRateId)).toEqual([
    '1',
    '2',
    '3',
  ]);
});

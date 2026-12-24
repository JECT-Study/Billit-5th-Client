import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HttpResponse, http } from 'msw';
import { setupServer } from 'msw/node';
import { useEffect } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { useMySettlementTripsQuery } from '@/features/settlement/hooks/useMySettlementTripsQuery';
import { apiBaseUrl } from '@/lib/api';
import { mobileTokenStorage } from '@/lib/tokenStorage';

jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn(), setToken: jest.fn() },
}));

const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const statementsUrl = `${apiBaseUrl}/api/v1/me/settlement-statements`;

function createStatement(settlementId: string, tripId: string) {
  return {
    settlementId,
    tripId,
    tripName: `${tripId} 여행`,
    tripStartDate: '2026-11-01',
    tripEndDate: '2026-11-05',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    expenseCount: 1,
    createdAt: '2026-11-05T03:04:00Z',
    totals: [],
    tripMemberId: '11',
    mySendTotals: null,
  };
}

function createPage(page: number, hasNext: boolean) {
  return { page, size: 100, totalElements: 3, hasNext };
}

let result: ReturnType<typeof useMySettlementTripsQuery> | undefined;
let renderer: ReactTestRenderer | undefined;
let queryClient: QueryClient | undefined;

type QueryResult = ReturnType<typeof useMySettlementTripsQuery>;

function Probe({ onResult }: { onResult: (query: QueryResult) => void }) {
  const query = useMySettlementTripsQuery();
  useEffect(() => {
    onResult(query);
  });
  return null;
}

function handleResult(query: QueryResult) {
  result = query;
}

async function renderQuery() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient = client;
  await act(async () => {
    renderer = create(
      <QueryClientProvider client={client}>
        <Probe onResult={handleResult} />
      </QueryClientProvider>,
    );
  });
}

async function waitForSettled() {
  for (let count = 0; count < 50 && result?.isPending; count += 1) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
  }
}

beforeEach(() => {
  result = undefined;
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token');
});

afterEach(() => {
  act(() => renderer?.unmount());
  queryClient?.clear();
});

describe('useMySettlementTripsQuery', () => {
  it('hasNext가 true면 다음 페이지를 이어서 받아 여행별로 묶는다', async () => {
    const requests: {
      tripId: string | null;
      page: string | null;
      size: string | null;
    }[] = [];
    server.use(
      http.get(statementsUrl, ({ request }) => {
        const params = new URL(request.url).searchParams;
        requests.push({
          tripId: params.get('tripId'),
          page: params.get('page'),
          size: params.get('size'),
        });
        if (params.get('page') === '0') {
          return HttpResponse.json({
            data: [
              createStatement('903', 'tokyo'),
              createStatement('902', 'osaka'),
            ],
            page: createPage(0, true),
          });
        }
        return HttpResponse.json({
          data: [createStatement('901', 'tokyo')],
          page: createPage(1, false),
        });
      }),
    );

    await renderQuery();
    await waitForSettled();

    expect(requests).toEqual([
      { tripId: null, page: '0', size: '100' },
      { tripId: null, page: '1', size: '100' },
    ]);
    expect(result?.isSuccess).toBe(true);
    expect(result?.data?.map((trip) => trip.tripId)).toEqual([
      'tokyo',
      'osaka',
    ]);
  });

  it('중간 페이지가 실패하면 에러 상태가 된다', async () => {
    const requestedPages: (string | null)[] = [];
    server.use(
      http.get(statementsUrl, ({ request }) => {
        const page = new URL(request.url).searchParams.get('page');
        requestedPages.push(page);
        if (page === '0') {
          return HttpResponse.json({
            data: [createStatement('903', 'tokyo')],
            page: createPage(0, true),
          });
        }
        if (page === '1') {
          return HttpResponse.json(
            { code: 'INTERNAL_SERVER_ERROR' },
            { status: 500 },
          );
        }
        return HttpResponse.json({
          data: [createStatement('901', 'osaka')],
          page: createPage(2, false),
        });
      }),
    );

    await renderQuery();
    await waitForSettled();

    expect(requestedPages).toEqual(['0', '1']);
    expect(result?.isError).toBe(true);
    expect(result?.data).toBeUndefined();
  });
});

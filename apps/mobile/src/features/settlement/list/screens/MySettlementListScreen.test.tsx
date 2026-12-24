import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { SettlementFilterChips } from '@/features/settlement/components/SettlementFilterChips';
import { MySettlementList } from '@/features/settlement/list/components/MySettlementList';
import { MySettlementListScreen } from '@/features/settlement/list/screens/MySettlementListScreen';
import { getMySettlementStatements } from '@/features/settlement/services/settlementApi';
import { getTrip } from '@/features/trip/services/tripApi';
import { Skeleton } from '@/shared/ui/Skeleton';
import { Text } from '@/shared/ui/Text';

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), canGoBack: jest.fn() },
}));
jest.mock('@/features/settlement/services/settlementApi', () => ({
  getMySettlementStatements: jest.fn(),
}));
jest.mock('@/features/trip/services/tripApi', () => ({ getTrip: jest.fn() }));
jest.mock('@/features/settlement/list/components/MySettlementList', () => ({
  MySettlementList: () => null,
}));
jest.mock('@/features/settlement/components/SettlementFilterChips', () => ({
  SettlementFilterChips: () => null,
}));
jest.mock('@/shared/ui/Skeleton', () => ({ Skeleton: () => null }));

const emptyPage = { page: 0, size: 20, totalElements: 0, hasNext: false };
const statement = {
  settlementId: '900',
  tripId: '123',
  tripName: '오사카 여행',
  tripStartDate: '2026-11-01',
  tripEndDate: '2026-11-05',
  status: 'CANCELED' as const,
  settlementMethod: 'KRW_UNIFIED' as const,
  expenseCount: 1,
  createdAt: '2026-11-05T03:04:00Z',
  totals: [],
  tripMemberId: '11',
  mySendTotals: null,
};

let screen: ReactTestRenderer | undefined;
let queryClient: QueryClient | undefined;

async function renderScreen() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  queryClient = client;
  await act(async () => {
    screen = create(
      <QueryClientProvider client={client}>
        <MySettlementListScreen tripId="123" />
      </QueryClientProvider>,
    );
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

function getHeaderTexts() {
  return screen?.root
    .findAllByType(Text)
    .filter((text) => text.props.accessibilityRole === 'header')
    .map((text) => text.props.children);
}

afterEach(() => {
  act(() => screen?.unmount());
  queryClient?.clear();
  jest.clearAllMocks();
});

describe('MySettlementListScreen', () => {
  it('여행 상세 없이 정산 응답의 여행 이름을 제목으로 보여 준다', async () => {
    jest.mocked(getMySettlementStatements).mockResolvedValue({
      data: [statement],
      page: { ...emptyPage, totalElements: 1 },
    });

    await renderScreen();

    expect(getHeaderTexts()).toEqual(['정산 선택', '오사카 여행']);
    expect(getMySettlementStatements).toHaveBeenCalledWith(
      expect.objectContaining({ tripId: '123', status: undefined }),
    );
    expect(getTrip).not.toHaveBeenCalled();
  });

  it('정산이 없으면 제목 스켈레톤을 남기지 않는다', async () => {
    jest.mocked(getMySettlementStatements).mockResolvedValue({
      data: [],
      page: emptyPage,
    });

    await renderScreen();

    expect(getHeaderTexts()).toEqual(['정산 선택']);
    expect(screen?.root.findAllByType(Skeleton)).toHaveLength(0);
  });

  it.each([
    [undefined, '아직 정산 내용이 없어요.'],
    ['IN_PROGRESS', '정산중인 내역이 없어요.'],
    ['COMPLETED', '정산완료된 내역이 없어요.'],
    ['CANCELED', '취소된 정산이 없어요.'],
  ] as const)(
    '%s 필터가 비었을 때 "%s"를 보여 준다',
    async (status, message) => {
      jest.mocked(getMySettlementStatements).mockResolvedValue({
        data: [],
        page: emptyPage,
      });
      await renderScreen();

      await act(async () => {
        screen?.root.findByType(SettlementFilterChips).props.onChange(status);
      });

      expect(screen?.root.findByType(MySettlementList).props.emptyMessage).toBe(
        message,
      );
    },
  );
});

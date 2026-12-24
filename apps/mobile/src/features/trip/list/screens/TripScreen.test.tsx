import { QueryClientProvider } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TripScreen } from '@/features/trip/list/screens/TripScreen';
import { getTodayIsoDate } from '@/features/trip/list/tripListDisplay';
import { listTrips } from '@/features/trip/services/tripApi';
import { connectQueryFocusToAppState, queryClient } from '@/lib/queryClient';

jest.setTimeout(20_000);

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  router: { push: jest.fn() },
  useFocusEffect: (effect: () => void) =>
    jest.requireActual('react').useEffect(effect, [effect]),
}));
jest.mock('@/lib/sentry', () => ({ reportError: jest.fn() }));
jest.mock('@/features/trip/services/tripApi', () => ({ listTrips: jest.fn() }));
jest.mock('@/features/trip/list/tripListDisplay', () => ({
  ...jest.requireActual('@/features/trip/list/tripListDisplay'),
  getTodayIsoDate: jest.fn(),
}));
jest.mock('@/features/trip/hooks/usePrefetchTrip', () => ({
  usePrefetchTrip: () => jest.fn(),
}));
jest.mock(
  '@/features/trip/invitation/hooks/useInviteCodeDialogOnSignup',
  () => ({
    useInviteCodeDialogOnSignup: () => ({
      isOpen: false,
      open: jest.fn(),
      close: jest.fn(),
    }),
  }),
);
jest.mock('@/features/trip/invitation/components/InviteCodeDialog', () => ({
  InviteCodeDialog: () => null,
}));
jest.mock('@/features/notification/components/NotificationLogoHeader', () => ({
  NotificationLogoHeader: () => null,
}));
jest.mock('@/features/trip/list/components/TripEmptyState', () => ({
  TripEmptyState: () => null,
}));
jest.mock('@/features/trip/list/components/TripCardStack', () => ({
  TripCardStack: () => null,
}));
jest.mock('@/shared/ui/GradientBackground', () => ({
  GradientBackground: () => null,
}));

const appStateListeners = new Set<(status: AppStateStatus) => void>();
const handleOpenParticipantSheet = jest.fn();
let screen: ReactTestRenderer;

async function flushQueries() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function changeAppState(status: AppStateStatus) {
  await act(async () => {
    [...appStateListeners].forEach((listener) => listener(status));
    // 앱에서처럼 React Query의 포커스 처리가 화면 갱신보다 먼저 끝나게 한다.
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await flushQueries();
}

function getRequests() {
  return jest
    .mocked(listTrips)
    .mock.calls.map(([{ today, filter, page }]) => ({ today, filter, page }));
}

beforeEach(async () => {
  jest.mocked(getTodayIsoDate).mockReturnValue('2026-12-20');
  jest.mocked(listTrips).mockResolvedValue({
    data: [],
    page: { page: 0, size: 20, hasNext: false },
  } as never);
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_type, listener) => {
      const handler = listener as (status: AppStateStatus) => void;
      appStateListeners.add(handler);
      return { remove: () => appStateListeners.delete(handler) } as never;
    });
  connectQueryFocusToAppState();
  await act(async () => {
    screen = create(
      <QueryClientProvider client={queryClient}>
        <TripScreen onOpenParticipantSheet={handleOpenParticipantSheet} />
      </QueryClientProvider>,
    );
  });
  await flushQueries();
  jest.mocked(listTrips).mockClear();
});

afterEach(() => {
  act(() => screen.unmount());
  queryClient.clear();
  appStateListeners.clear();
  jest.restoreAllMocks();
});

it('앱이 다시 활성화되면 목록 쿼리마다 한 번만 조회한다', async () => {
  await changeAppState('background');
  await changeAppState('active');

  expect(getRequests()).toEqual([
    { today: '2026-12-20', filter: undefined, page: 0 },
    { today: '2026-12-20', filter: 'ONGOING', page: 0 },
  ]);
});

it('날짜가 바뀐 뒤 돌아오면 새 날짜로만 조회한다', async () => {
  await changeAppState('background');
  jest.mocked(getTodayIsoDate).mockReturnValue('2026-12-21');
  await changeAppState('active');

  expect(getRequests()).toEqual([
    { today: '2026-12-21', filter: undefined, page: 0 },
    { today: '2026-12-21', filter: 'ONGOING', page: 0 },
  ]);
});

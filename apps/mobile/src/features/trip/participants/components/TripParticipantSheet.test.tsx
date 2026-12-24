import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TripParticipantSheet } from '@/features/trip/participants/components/TripParticipantSheet';

jest.setTimeout(20_000);

type RemoveEvent = {
  preventDefault: () => void;
  data: { action: { type: string; target?: string } };
};

const mockScreenDispatch = jest.fn();
const mockRootDispatch = jest.fn();
const mockAnimateClose = jest.fn((onFinished: () => void) => onFinished());
let mockBeforeRemove: (event: RemoveEvent) => void;
const mockNavigation = {
  dispatch: mockScreenDispatch,
  addListener: (_type: string, listener: typeof mockBeforeRemove) => {
    mockBeforeRemove = listener;
    return () => undefined;
  },
};
const mockRootNavigation = { current: { dispatch: mockRootDispatch } };

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  router: { dismissTo: jest.fn(), push: jest.fn() },
  useFocusEffect: jest.fn(),
  useIsFocused: () => false,
  useNavigation: () => mockNavigation,
  useNavigationContainerRef: () => mockRootNavigation,
}));
jest.mock('@tanstack/react-query', () => ({
  useMutation: () => ({ isPending: false, mutate: jest.fn() }),
  useQueryClient: () => ({ getQueriesData: () => [] }),
}));
jest.mock('@/lib/analytics', () => ({ trackEvent: jest.fn() }));
jest.mock('@/features/trip/services/tripApi', () => ({}));
jest.mock('@/features/trip/participants/participantSheetPlaceholder', () => ({
  getParticipantSkeletonCounts: () => ({ joined: 1, empty: 0 }),
}));
jest.mock(
  '@/features/trip/participants/components/ParticipantSheetSkeleton',
  () => ({ ParticipantSheetSkeleton: () => null }),
);
jest.mock('@/features/trip/participants/hooks/useParticipantDetail', () => ({
  useParticipantDetail: () => ({
    detail: { isPending: true, isError: false },
    trip: undefined,
    accessNotice: null,
    refresh: jest.fn(),
  }),
}));
jest.mock(
  '@/features/trip/participants/hooks/useParticipantSheetGesture',
  () => ({
    useParticipantSheetGesture: () => ({
      sheetTranslateY: 0,
      dimOpacity: 1,
      handleSheetLayout: jest.fn(),
      sheetPanResponder: { panHandlers: {} },
      animateClose: mockAnimateClose,
    }),
  }),
);

let sheet: ReactTestRenderer;

afterEach(() => {
  act(() => sheet.unmount());
});

it('시트를 내린 뒤 막았던 이동을 루트에서 다시 실행한다', () => {
  act(() => {
    sheet = create(<TripParticipantSheet tripId="trip-1" />);
  });
  const action = { type: 'POP_TO', target: 'root-stack' };
  const preventDefault = jest.fn();

  act(() => mockBeforeRemove({ preventDefault, data: { action } }));

  expect(preventDefault).toHaveBeenCalledTimes(1);
  expect(mockAnimateClose).toHaveBeenCalledTimes(1);
  expect(mockRootDispatch).toHaveBeenCalledWith(action);
  expect(mockScreenDispatch).not.toHaveBeenCalled();

  act(() => mockBeforeRemove({ preventDefault, data: { action } }));
  expect(preventDefault).toHaveBeenCalledTimes(1);
});

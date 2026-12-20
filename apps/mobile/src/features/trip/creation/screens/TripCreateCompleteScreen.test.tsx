import { router, useLocalSearchParams } from 'expo-router';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { TripCreateCompleteScreen } from '@/features/trip/creation/screens/TripCreateCompleteScreen';

jest.setTimeout(20_000);

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({
  router: { canDismiss: jest.fn(), dismissTo: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: jest.fn(),
}));
jest.mock('@/features/trip/invitation/hooks/useTripInvitationQuery', () => ({
  useTripInvitationQuery: () => ({ error: null, isFetching: false }),
}));
jest.mock('@/features/trip/creation/components/TripCreatedFanfare', () => ({
  TripCreatedFanfare: () => null,
}));
jest.mock('@/shared/ui/CompletionGlow', () => ({ CompletionGlow: () => null }));
jest.mock('@/shared/ui/GradientText', () => ({ GradientText: () => null }));

const OPEN_TRIP_HREF = {
  pathname: '/trips',
  params: { openTripId: 'trip-1' },
};

let screen: ReactTestRenderer;

function renderScreen(tripId?: string) {
  jest.mocked(useLocalSearchParams).mockReturnValue(tripId ? { tripId } : {});
  act(() => {
    screen = create(<TripCreateCompleteScreen />);
  });
}

function pressGoToTrip() {
  act(() => {
    screen.root
      .find(
        (node) =>
          node.props.label === '여행방으로 이동하기' && node.props.onPress,
      )
      .props.onPress();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(router.canDismiss).mockReturnValue(true);
});

afterEach(() => {
  act(() => screen.unmount());
});

it('여행방으로 이동하면 열 여행을 넘기며 기존 목록으로 돌아간다', () => {
  renderScreen('trip-1');
  pressGoToTrip();

  expect(router.dismissTo).toHaveBeenCalledWith(OPEN_TRIP_HREF);
  expect(router.replace).not.toHaveBeenCalled();
});

it('돌아갈 화면이 없으면 열 여행을 넘기며 목록으로 교체한다', () => {
  jest.mocked(router.canDismiss).mockReturnValue(false);
  renderScreen('trip-1');
  pressGoToTrip();

  expect(router.replace).toHaveBeenCalledWith(OPEN_TRIP_HREF);
  expect(router.dismissTo).not.toHaveBeenCalled();
});

it('여행 ID가 없으면 목록으로만 돌아간다', () => {
  renderScreen();
  pressGoToTrip();

  expect(router.dismissTo).toHaveBeenCalledWith('/trips');
});

it('헤더 뒤로 가기는 기존 목록으로 돌아간다', () => {
  renderScreen('trip-1');
  act(() => {
    screen.root.find((node) => node.props.onPressBack).props.onPressBack();
  });

  expect(router.dismissTo).toHaveBeenCalledWith('/trips');
  expect(router.replace).not.toHaveBeenCalled();
});

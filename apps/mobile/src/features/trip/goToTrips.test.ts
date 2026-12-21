import { router } from 'expo-router';

import { goToTrips } from '@/features/trip/goToTrips';

jest.mock('expo-router', () => ({
  router: { canDismiss: jest.fn(), dismissTo: jest.fn(), replace: jest.fn() },
}));

const OPEN_TRIP_HREF = {
  pathname: '/trips',
  params: { openTripId: 'trip-1' },
};

beforeEach(() => {
  jest.resetAllMocks();
});

it('돌아갈 화면이 있으면 기존 목록으로 돌아간다', () => {
  jest.mocked(router.canDismiss).mockReturnValue(true);

  goToTrips();
  goToTrips({ openTripId: 'trip-1' });

  expect(jest.mocked(router.dismissTo).mock.calls).toEqual([
    ['/trips'],
    [OPEN_TRIP_HREF],
  ]);
  expect(router.replace).not.toHaveBeenCalled();
});

it('돌아갈 화면이 없으면 목록으로 교체한다', () => {
  jest.mocked(router.canDismiss).mockReturnValue(false);

  goToTrips();
  goToTrips({ openTripId: 'trip-1' });

  expect(jest.mocked(router.replace).mock.calls).toEqual([
    ['/trips'],
    [OPEN_TRIP_HREF],
  ]);
  expect(router.dismissTo).not.toHaveBeenCalled();
});

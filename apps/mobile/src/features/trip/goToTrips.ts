import { router } from 'expo-router';

type GoToTripsParams = { openTripId: string };

export function goToTrips(params?: GoToTripsParams) {
  const destination = params
    ? { pathname: '/trips' as const, params }
    : ('/trips' as const);
  // replace는 아래에 남은 목록 화면을 두고 새 목록을 만들므로, 돌아갈 화면이 없을 때만 쓴다.
  if (router.canDismiss()) router.dismissTo(destination);
  else router.replace(destination);
}

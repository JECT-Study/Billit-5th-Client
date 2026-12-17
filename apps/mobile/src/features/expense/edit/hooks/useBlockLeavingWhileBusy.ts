import { useNavigationContainerRef } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';

import { useDisableBackGesture } from '@/shared/hooks/useDisableBackGesture';

export function useBlockLeavingWhileBusy(
  isBusy: boolean,
  isSaving: () => boolean,
) {
  const rootNavigation = useNavigationContainerRef();
  // 상위 스택으로 이동할 때 하위 화면의 source가 붙지 않도록 루트에서 재실행한다.
  usePreventRemove(isBusy, ({ data }) => {
    if (!isSaving()) rootNavigation.current?.dispatch(data.action);
  });
  useDisableBackGesture(isBusy);
}

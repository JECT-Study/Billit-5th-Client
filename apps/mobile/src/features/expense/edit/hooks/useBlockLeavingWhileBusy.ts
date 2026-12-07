import { useNavigation } from 'expo-router';
import {
  usePreventRemove,
  type NavigationProp,
  type ParamListBase,
} from 'expo-router/react-navigation';
import { useEffect } from 'react';

type Navigation = NavigationProp<ParamListBase>;

// 이 화면의 스와이프만 끄면 바깥 스택이 대신 받아 다른 화면이 밀려 나오므로 바깥 스택까지 끈다.
export function useBlockLeavingWhileBusy(
  isBusy: boolean,
  isSaving: () => boolean,
) {
  const navigation = useNavigation<Navigation>();
  // 저장 직후 이동은 isBusy가 아직 true로 렌더링된 상태라 막히므로, 저장이 끝났으면 그대로 진행한다.
  usePreventRemove(isBusy, ({ data }) => {
    if (!isSaving()) navigation.dispatch(data.action);
  });
  useEffect(() => {
    const navigations: Navigation[] = [];
    for (
      let current: Navigation | undefined = navigation;
      current;
      current = current.getParent()
    ) {
      navigations.push(current);
    }
    navigations.forEach((item) => item.setOptions({ gestureEnabled: !isBusy }));
    return () =>
      navigations.forEach((item) => item.setOptions({ gestureEnabled: true }));
  }, [navigation, isBusy]);
}

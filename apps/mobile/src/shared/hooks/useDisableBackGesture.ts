import { useNavigation } from 'expo-router';
import type {
  NavigationProp,
  ParamListBase,
} from 'expo-router/react-navigation';
import { useEffect } from 'react';

type Navigation = NavigationProp<ParamListBase>;

// 이 화면의 스와이프만 끄면 바깥 스택이 대신 받아 다른 화면이 밀려 나오므로 바깥 스택까지 끈다.
export function useDisableBackGesture(isDisabled: boolean) {
  const navigation = useNavigation<Navigation>();
  useEffect(() => {
    const navigations: Navigation[] = [];
    for (
      let current: Navigation | undefined = navigation;
      current;
      current = current.getParent()
    ) {
      navigations.push(current);
    }
    navigations.forEach((item) =>
      item.setOptions({ gestureEnabled: !isDisabled }),
    );
    return () =>
      navigations.forEach((item) => item.setOptions({ gestureEnabled: true }));
  }, [navigation, isDisabled]);
}

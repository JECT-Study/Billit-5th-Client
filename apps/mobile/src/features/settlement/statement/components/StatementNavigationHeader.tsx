import { Pressable } from 'react-native';

import { CloseSmIcon } from '@/shared/ui/icons';
import { NavigationHeader } from '@/shared/ui/NavigationHeader';

type StatementNavigationHeaderProps = {
  title: string;
  onPressBack: () => void;
  onPressClose?: () => void;
};

export function StatementNavigationHeader({
  title,
  onPressBack,
  onPressClose,
}: StatementNavigationHeaderProps) {
  function handlePressBack() {
    onPressBack();
  }

  function handlePressClose() {
    onPressClose?.();
  }

  return (
    <NavigationHeader
      title={title}
      onPressBack={handlePressBack}
      right={
        onPressClose ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="닫기"
            onPress={handlePressClose}
            className="h-[44px] w-[44px] items-center justify-center"
          >
            <CloseSmIcon />
          </Pressable>
        ) : undefined
      }
    />
  );
}

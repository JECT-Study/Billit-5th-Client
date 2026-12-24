import {
  InputAccessoryView,
  Keyboard,
  Platform,
  Pressable,
  View,
} from 'react-native';

import { Text } from '@/shared/ui/Text';

export function NumericKeyboardAccessory({ nativeID }: { nativeID: string }) {
  if (Platform.OS !== 'ios') return null;

  function handleDone() {
    Keyboard.dismiss();
  }

  return (
    <InputAccessoryView nativeID={nativeID}>
      <View className="border-gray-2 h-48 flex-row items-center justify-end border-t bg-white px-16">
        <Pressable
          accessibilityRole="button"
          onPress={handleDone}
          className="h-full min-w-[64px] items-center justify-center"
        >
          <Text className="text-body-1 text-sky-70 font-semibold">완료</Text>
        </Pressable>
      </View>
    </InputAccessoryView>
  );
}

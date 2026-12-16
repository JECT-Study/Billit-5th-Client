import { View } from 'react-native';

type SwitchProps = {
  isOn: boolean;
};

// 표시만 담당한다. 누르기와 접근성 상태는 감싸는 행(Pressable)에서 다룬다.
export function Switch({ isOn }: SwitchProps) {
  return (
    <View
      className={`h-28 w-[64px] items-center rounded-full p-2 ${
        isOn ? 'bg-sky-60 flex-row' : 'bg-gray-3 flex-row-reverse'
      }`}
    >
      <View className="flex-1 items-center">
        <View
          className={
            isOn
              ? 'h-10 w-[1px] bg-white'
              : 'h-10 w-10 rounded-full border border-[#B3B3B3]'
          }
        />
      </View>
      <View className="h-24 w-[39px] rounded-full bg-white" />
    </View>
  );
}

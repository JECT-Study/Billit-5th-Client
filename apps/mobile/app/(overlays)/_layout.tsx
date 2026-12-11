// 이전 화면 위에 배경이 비치게 띄우는 시트형 화면. 시트 위로 쌓인 화면은 스와이프로 시트에 돌아온다.
import { Stack } from 'expo-router';

export default function OverlayLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen
        name="trips/[tripId]/participants/index"
        options={{ contentStyle: { backgroundColor: 'transparent' } }}
      />
    </Stack>
  );
}

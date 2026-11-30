// 탭 바 없이 진행하는 작업 흐름. 완료하거나 취소하면 이전 화면으로 돌아간다.
import { Stack } from 'expo-router';

export default function FlowLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="trips/new" options={{ gestureEnabled: false }} />
      <Stack.Screen name="trips/[tripId]/index" />
      <Stack.Screen name="trips/[tripId]/settings" />
      <Stack.Screen name="trips/[tripId]/expenses/[expenseId]/index" />
      {/* 스와이프로 나가면 수정 잠금 해제와 저장 중 이탈 처리를 거치지 않으므로 막는다. */}
      <Stack.Screen
        name="trips/[tripId]/expenses/[expenseId]/edit"
        options={{ gestureEnabled: false }}
      />
    </Stack>
  );
}

// 탭 바 없이 진행하는 작업 흐름. 완료하거나 취소하면 이전 화면으로 돌아간다.
import { Stack } from 'expo-router';

export default function FlowLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="trips/new" options={{ gestureEnabled: false }} />
      <Stack.Screen name="trips/[tripId]/index" />
      <Stack.Screen name="trips/[tripId]/settings" />
      <Stack.Screen name="trips/[tripId]/settlements/new" />
      <Stack.Screen name="trips/[tripId]/settlements/[settlementId]/index" />
      <Stack.Screen name="trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]/index" />
      <Stack.Screen name="trips/[tripId]/settlements/[settlementId]/statements/[tripMemberId]/expenses" />
      <Stack.Screen name="notifications/index" />
      <Stack.Screen name="my/settlement-statements/[settlementId]/index" />
      <Stack.Screen name="my/settlement-statements/[settlementId]/expenses" />
      <Stack.Screen name="trips/[tripId]/expenses/[expenseId]/index" />
      <Stack.Screen name="trips/[tripId]/expenses/[expenseId]/edit" />
    </Stack>
  );
}

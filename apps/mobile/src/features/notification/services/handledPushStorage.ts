import * as SecureStore from 'expo-secure-store';

const LAST_HANDLED_PUSH_KEY = 'billit.lastHandledPushId';

let lastHandledPushId: string | null = null;

// 처음 처리하는 푸시면 처리했다고 남기고 true를 돌려준다.
// Android는 앱을 다시 켤 때 이미 처리한 푸시를 다시 전달할 수 있어 기기에도 저장한다.
export async function claimPush(pushId: string): Promise<boolean> {
  if (lastHandledPushId === pushId) return false;
  lastHandledPushId = pushId;

  const savedPushId = await SecureStore.getItemAsync(
    LAST_HANDLED_PUSH_KEY,
  ).catch(() => null);
  if (savedPushId === pushId) return false;
  await SecureStore.setItemAsync(LAST_HANDLED_PUSH_KEY, pushId).catch(
    () => undefined,
  );
  return true;
}

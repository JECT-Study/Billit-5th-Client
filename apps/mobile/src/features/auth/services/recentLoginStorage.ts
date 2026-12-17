import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { SocialProvider } from '@/features/auth/services/socialSignIn';
import { waitForSocialCleanup } from '@/features/auth/services/socialCleanupGate';

const recentLoginProviderKey = 'billit.recentLoginProvider';
const socialProviders: readonly SocialProvider[] = ['GOOGLE', 'KAKAO', 'APPLE'];
let desiredProvider: SocialProvider | null = null;
let revision = 0;
let writes: Promise<void> = Promise.resolve();

async function writeProvider(provider: SocialProvider | null) {
  if (Platform.OS === 'web') {
    if (typeof localStorage !== 'undefined') {
      if (provider) localStorage.setItem(recentLoginProviderKey, provider);
      else localStorage.removeItem(recentLoginProviderKey);
    }
  } else if (provider) {
    await SecureStore.setItemAsync(recentLoginProviderKey, provider);
  } else {
    await SecureStore.deleteItemAsync(recentLoginProviderKey);
  }
}

// 쓰는 도중 새 로그인이나 탈퇴가 발생해도 마지막 상태가 저장되도록 한다.
function reconcileProvider() {
  const operation = writes.then(async () => {
    let writtenRevision: number;
    do {
      writtenRevision = revision;
      await writeProvider(desiredProvider);
    } while (writtenRevision !== revision);
  });
  writes = operation.catch(() => undefined);
  return operation;
}

// 로그아웃해도 남겨 두어야 해서 토큰과 따로 저장한다
export async function saveRecentLoginProvider(provider: SocialProvider) {
  desiredProvider = provider;
  revision += 1;
  await reconcileProvider();
}

export async function getRecentLoginProvider(): Promise<SocialProvider | null> {
  await waitForSocialCleanup();
  const value =
    Platform.OS === 'web'
      ? typeof localStorage === 'undefined'
        ? null
        : localStorage.getItem(recentLoginProviderKey)
      : await SecureStore.getItemAsync(recentLoginProviderKey);

  return socialProviders.find((provider) => provider === value) ?? null;
}

export async function clearRecentLoginProvider() {
  desiredProvider = null;
  const clearRevision = ++revision;
  try {
    // 삭제가 지연돼도 새 로그인 저장은 기다리지 않는다.
    await writeProvider(null);
  } finally {
    if (clearRevision !== revision) await reconcileProvider();
  }
}

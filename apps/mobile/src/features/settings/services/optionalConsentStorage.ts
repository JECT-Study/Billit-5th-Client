import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import {
  optionalConsentsSchema,
  type OptionalConsents,
} from '@/features/settings/optionalConsentsSchema';

const OPTIONAL_CONSENTS_KEY = 'billit.optionalConsents';

// 로그아웃 직후 다시 로그인해도 삭제가 새 저장보다 늦게 끝나지 않도록 순서대로 처리한다.
let storageQueue: Promise<unknown> = Promise.resolve();

function enqueue(task: () => Promise<void>): Promise<void> {
  const result = storageQueue.then(task);
  storageQueue = result.catch(() => undefined);
  return result;
}

// 웹은 수집하지 않아 저장하지 않는다.
export function readStoredConsents(): OptionalConsents | null {
  if (Platform.OS === 'web') return null;
  try {
    const value = SecureStore.getItem(OPTIONAL_CONSENTS_KEY);
    return value ? optionalConsentsSchema.parse(JSON.parse(value)) : null;
  } catch {
    return null;
  }
}

export function saveStoredConsents(consents: OptionalConsents) {
  return enqueue(async () => {
    if (Platform.OS === 'web') return;
    await SecureStore.setItemAsync(
      OPTIONAL_CONSENTS_KEY,
      JSON.stringify(consents),
    );
  });
}

export function clearStoredConsents() {
  return enqueue(async () => {
    if (Platform.OS === 'web') return;
    await SecureStore.deleteItemAsync(OPTIONAL_CONSENTS_KEY);
  });
}

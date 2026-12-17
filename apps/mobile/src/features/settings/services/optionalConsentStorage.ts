import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { z } from 'zod';

import {
  optionalConsentsSchema,
  type OptionalConsents,
} from '@/features/settings/optionalConsentsSchema';

const OPTIONAL_CONSENTS_KEY = 'billit.optionalConsents';

// 로그아웃 때 삭제하지 못해도 다른 계정에 쓰이지 않도록 회원 ID와 함께 저장한다.
const storedConsentsSchema = z.object({
  memberId: z.string(),
  consents: optionalConsentsSchema,
});

// 로그아웃 직후 다시 로그인해도 삭제가 새 저장보다 늦게 끝나지 않도록 순서대로 처리한다.
let storageQueue: Promise<unknown> = Promise.resolve();

function enqueue(task: () => Promise<void>): Promise<void> {
  const result = storageQueue.then(task);
  storageQueue = result.catch(() => undefined);
  return result;
}

// 웹은 수집하지 않아 저장하지 않는다.
export function readStoredConsents(
  memberId: string | null,
): OptionalConsents | null {
  if (Platform.OS === 'web' || !memberId) return null;
  try {
    const value = SecureStore.getItem(OPTIONAL_CONSENTS_KEY);
    if (!value) return null;
    const stored = storedConsentsSchema.parse(JSON.parse(value));
    return stored.memberId === memberId ? stored.consents : null;
  } catch {
    return null;
  }
}

export function saveStoredConsents(
  memberId: string | null,
  consents: OptionalConsents,
) {
  if (!memberId) return clearStoredConsents();
  return enqueue(async () => {
    if (Platform.OS === 'web') return;
    try {
      await SecureStore.setItemAsync(
        OPTIONAL_CONSENTS_KEY,
        JSON.stringify({ memberId, consents }),
      );
    } catch (error) {
      // 철회를 저장하지 못했을 때 이전 동의가 남아 있으면 다음 시작 때 다시 켜진다.
      await SecureStore.deleteItemAsync(OPTIONAL_CONSENTS_KEY);
      throw error;
    }
  });
}

export function clearStoredConsents() {
  return enqueue(async () => {
    if (Platform.OS === 'web') return;
    await SecureStore.deleteItemAsync(OPTIONAL_CONSENTS_KEY);
  });
}

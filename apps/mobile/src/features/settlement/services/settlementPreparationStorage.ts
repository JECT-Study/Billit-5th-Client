import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { z } from 'zod';

import { getMemberIdFromAccessToken } from '@/features/expense/shared/currentMember';
import type { Preparation } from '@/features/settlement/settlementSchema';
import { mobileTokenStorage } from '@/lib/tokenStorage';

const storageKey = 'billit.settlement.preparations.v1';
const savedPreparationSchema = z.object({
  settlementId: z.string(),
  lockToken: z.uuid(),
  startedAt: z.number().optional(),
});
export type SavedPreparation = Pick<
  Preparation,
  'settlementId' | 'lockToken'
> & {
  startedAt?: number;
};
const savedSchema = z.record(
  z.string(),
  z.object({ ownerMemberId: z.string(), preparation: savedPreparationSchema }),
);
type Saved = z.infer<typeof savedSchema>;
let writeQueue: Promise<unknown> = Promise.resolve();

async function readRaw() {
  if (Platform.OS === 'web')
    return typeof localStorage === 'undefined'
      ? null
      : localStorage.getItem(storageKey);
  return SecureStore.getItemAsync(storageKey);
}

async function writeRaw(value: string | null) {
  if (Platform.OS === 'web') {
    if (typeof localStorage === 'undefined')
      throw new Error('정산 준비 정보를 저장할 수 없어요.');
    if (value) localStorage.setItem(storageKey, value);
    else localStorage.removeItem(storageKey);
    return;
  }
  if (value) await SecureStore.setItemAsync(storageKey, value);
  else await SecureStore.deleteItemAsync(storageKey);
}

async function readAll(): Promise<Saved> {
  const raw = await readRaw();
  if (!raw) return {};
  try {
    return savedSchema.parse(JSON.parse(raw));
  } catch {
    return {};
  }
}

function updateSaved(update: (saved: Saved) => void) {
  const operation = writeQueue.then(async () => {
    const saved = await readAll();
    update(saved);
    await writeRaw(Object.keys(saved).length ? JSON.stringify(saved) : null);
  });
  writeQueue = operation.catch(() => undefined);
  return operation;
}

export async function getSavedPreparation(tripId: string) {
  await writeQueue;
  const memberId = getMemberIdFromAccessToken(
    await mobileTokenStorage.getToken(),
  );
  if (!memberId) return null;
  const saved = (await readAll())[tripId];
  return saved?.ownerMemberId === memberId ? saved.preparation : null;
}

export async function savePreparation(
  tripId: string,
  preparation: SavedPreparation,
) {
  const memberId = getMemberIdFromAccessToken(
    await mobileTokenStorage.getToken(),
  );
  if (!memberId)
    throw new Error('정산 준비 정보를 저장할 회원을 확인하지 못했어요.');
  await updateSaved((saved) => {
    saved[tripId] = {
      ownerMemberId: memberId,
      preparation: {
        settlementId: preparation.settlementId,
        lockToken: preparation.lockToken,
        startedAt: preparation.startedAt,
      },
    };
  });
}

export function clearSavedPreparation(tripId: string, settlementId?: string) {
  return updateSaved((saved) => {
    if (
      !settlementId ||
      saved[tripId]?.preparation.settlementId === settlementId
    )
      delete saved[tripId];
  });
}

export function clearAllSavedPreparations() {
  const operation = writeQueue.then(() => writeRaw(null));
  writeQueue = operation.catch(() => undefined);
  return operation;
}

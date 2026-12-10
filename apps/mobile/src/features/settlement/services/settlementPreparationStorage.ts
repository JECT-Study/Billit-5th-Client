import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { z } from 'zod';

import { getMemberIdFromAccessToken } from '@/features/expense/creation/currentMember';
import { preparationSchema } from '@/features/settlement/settlementSchema';
import { mobileTokenStorage } from '@/lib/tokenStorage';

const storageKey = 'billit.settlement.preparations.v1';
const savedSchema = z.record(
  z.string(),
  z.object({ ownerMemberId: z.string(), preparation: preparationSchema }),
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
    if (typeof localStorage === 'undefined') return;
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
  preparation: z.infer<typeof preparationSchema>,
) {
  const memberId = getMemberIdFromAccessToken(
    await mobileTokenStorage.getToken(),
  );
  if (!memberId) return;
  await updateSaved((saved) => {
    saved[tripId] = { ownerMemberId: memberId, preparation };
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

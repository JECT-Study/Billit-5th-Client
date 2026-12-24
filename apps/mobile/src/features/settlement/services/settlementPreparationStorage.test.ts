import { mobileTokenStorage } from '@/lib/tokenStorage';

import {
  getSavedPreparation,
  savePreparation,
} from './settlementPreparationStorage';

const mockStore = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));
jest.mock('@/lib/tokenStorage', () => ({
  mobileTokenStorage: { getToken: jest.fn() },
}));
jest.mock('@/features/expense/shared/currentMember', () => ({
  getMemberIdFromAccessToken: jest.fn(() => '11'),
}));

const storageKey = 'billit.settlement.preparations.v1';
const preparation = {
  settlementId: '900',
  lockToken: '7c1e5b3a-2d4f-4a6b-9c8e-0f1a2b3c4d5e',
  expenseIds: Array.from({ length: 512 }, (_, index) => String(index + 1)),
  expiresAt: '2026-11-05T03:10:00Z',
};

beforeEach(() => {
  mockStore.clear();
  jest.clearAllMocks();
  jest.mocked(mobileTokenStorage.getToken).mockResolvedValue('member-token');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => mockStore.get(key) ?? null,
      setItem: (key: string, value: string) => mockStore.set(key, value),
      removeItem: (key: string) => mockStore.delete(key),
    },
  });
});

it('정산 ID와 잠금 토큰만 저장하고 복원한다', async () => {
  await savePreparation('123', preparation);

  expect(mockStore.get(storageKey)).toBe(
    JSON.stringify({
      '123': {
        ownerMemberId: '11',
        preparation: {
          settlementId: preparation.settlementId,
          lockToken: preparation.lockToken,
        },
      },
    }),
  );

  await expect(getSavedPreparation('123')).resolves.toEqual({
    settlementId: preparation.settlementId,
    lockToken: preparation.lockToken,
  });
});

it('이전 버전에 저장된 지출 목록을 읽고 다시 저장할 때 제거한다', async () => {
  mockStore.set(
    storageKey,
    JSON.stringify({
      '123': { ownerMemberId: '11', preparation },
    }),
  );

  const saved = await getSavedPreparation('123');
  expect(saved).toEqual({
    settlementId: preparation.settlementId,
    lockToken: preparation.lockToken,
  });

  await savePreparation('123', saved!);
  const stored = mockStore.get(storageKey);
  expect(stored).not.toContain('expenseIds');
  expect(stored).not.toContain('expiresAt');
});

it('기기 저장이 실패하면 호출자에게 오류를 전달한다', async () => {
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: () => null,
      setItem: () => {
        throw new Error('write failed');
      },
      removeItem: () => undefined,
    },
  });
  const SecureStore = jest.requireMock('expo-secure-store') as {
    setItemAsync: jest.Mock;
  };
  SecureStore.setItemAsync.mockRejectedValueOnce(new Error('write failed'));

  await expect(savePreparation('123', preparation)).rejects.toThrow(
    'write failed',
  );
});

it('정산 시작 시각을 함께 저장하고 복원한다', async () => {
  await savePreparation('123', { ...preparation, startedAt: 1_700_000 });

  await expect(getSavedPreparation('123')).resolves.toEqual({
    settlementId: preparation.settlementId,
    lockToken: preparation.lockToken,
    startedAt: 1_700_000,
  });
});

it('시작 시각 없이 저장된 이전 준비 정보도 읽는다', async () => {
  mockStore.set(
    storageKey,
    JSON.stringify({
      '123': {
        ownerMemberId: '11',
        preparation: {
          settlementId: preparation.settlementId,
          lockToken: preparation.lockToken,
        },
      },
    }),
  );

  const saved = await getSavedPreparation('123');
  expect(saved).toEqual({
    settlementId: preparation.settlementId,
    lockToken: preparation.lockToken,
  });
  expect(saved?.startedAt).toBeUndefined();
});

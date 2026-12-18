import * as SecureStore from 'expo-secure-store';

import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';

type ConsentModule = typeof import('./telemetryConsent');
type SessionEvents = typeof import('@/features/auth/services/sessionEvents');

const CONSENTS_KEY = 'billit.optionalConsents';
const mockStore = new Map<string, string>();
const mockSetAnalyticsEnabled = jest.fn();
const mockSetSentryEnabled = jest.fn();
const mockGetOptionalConsents = jest.fn();
const mockUpdateOptionalConsents = jest.fn();
const mockSession = { isStored: true, version: 0, memberId: '11' };

jest.mock('expo-secure-store', () => ({
  getItem: jest.fn((key: string) => mockStore.get(key) ?? null),
  setItemAsync: jest.fn(async (key: string, value: string) => {
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));
jest.mock('@/lib/analytics', () => ({
  setAnalyticsEnabled: (isEnabled: boolean) =>
    mockSetAnalyticsEnabled(isEnabled),
}));
jest.mock('@/lib/sentry', () => ({
  setSentryEnabled: (isEnabled: boolean) => mockSetSentryEnabled(isEnabled),
}));
jest.mock('@/lib/queryClient', () => ({
  queryClient: { setQueryData: jest.fn() },
}));
jest.mock('@/features/auth/services/authStorage', () => ({
  getSessionVersion: () => mockSession.version,
  hasStoredSession: async () => mockSession.isStored,
  hasStoredSessionSync: () => mockSession.isStored,
}));
jest.mock('@/lib/tokenStorage', () => ({
  readStoredTokenSync: () =>
    `header.${btoa(JSON.stringify({ sub: mockSession.memberId }))}.signature`,
}));
jest.mock('./optionalConsentsApi', () => ({
  getOptionalConsents: () => mockGetOptionalConsents(),
  updateOptionalConsents: (changes: unknown) =>
    mockUpdateOptionalConsents(changes),
}));

function toConsents(isUsage: boolean, isError: boolean): OptionalConsents {
  return {
    isOverseasTransferAgreed: false,
    isUsageAnalyticsAgreed: isUsage,
    isErrorAnalyticsAgreed: isError,
  };
}

function store(consents: OptionalConsents) {
  mockStore.set(CONSENTS_KEY, JSON.stringify({ memberId: '11', consents }));
}

function readStore() {
  const value = mockStore.get(CONSENTS_KEY);
  return value ? JSON.parse(value).consents : null;
}

function getEnabled() {
  return {
    analytics: mockSetAnalyticsEnabled.mock.lastCall?.[0],
    sentry: mockSetSentryEnabled.mock.lastCall?.[0],
  };
}

async function flush() {
  for (let i = 0; i < 5; i += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

let consent: ConsentModule;
let events: SessionEvents;

function logOut() {
  mockSession.version += 1;
  mockSession.isStored = false;
  events.notifySessionExpired();
}

function logIn() {
  mockSession.isStored = true;
  events.notifySignedIn();
}

beforeEach(() => {
  jest.clearAllMocks();
  mockStore.clear();
  mockSession.isStored = true;
  mockSession.version = 0;
  mockSession.memberId = '11';
  mockGetOptionalConsents.mockReset().mockRejectedValue(new Error('offline'));
  mockUpdateOptionalConsents.mockReset();
  jest.isolateModules(() => {
    consent = jest.requireActual('./telemetryConsent');
    events = jest.requireActual('@/features/auth/services/sessionEvents');
  });
});

describe('앱 시작', () => {
  it.each([
    [true, true],
    [true, false],
    [false, true],
    [false, false],
  ])('저장된 동의가 통계 %s, 오류 %s면 그대로 켠다', (usage, error) => {
    store(toConsents(usage, error));

    consent.startTelemetry();

    expect(getEnabled()).toEqual({ analytics: usage, sentry: error });
  });

  it('저장된 값이 없거나 읽을 수 없으면 둘 다 끈다', () => {
    consent.startTelemetry();
    expect(getEnabled()).toEqual({ analytics: false, sentry: false });

    mockStore.set(CONSENTS_KEY, '{"isUsageAnalyticsAgreed":');
    consent.startTelemetry();
    expect(getEnabled()).toEqual({ analytics: false, sentry: false });

    jest.mocked(SecureStore.getItem).mockImplementationOnce(() => {
      throw new Error('keychain locked');
    });
    consent.startTelemetry();
    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
  });

  it('세션이 없으면 저장된 값이 있어도 끄고 조회하지 않는다', async () => {
    mockSession.isStored = false;
    store(toConsents(true, true));

    consent.startTelemetry();
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
    expect(mockGetOptionalConsents).not.toHaveBeenCalled();
  });

  it('서버 값을 조회해 저장하고 반영한다', async () => {
    store(toConsents(true, true));
    mockGetOptionalConsents.mockResolvedValue(toConsents(false, true));

    consent.startTelemetry();
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: true });
    expect(readStore()).toEqual(toConsents(false, true));
  });

  it('조회에 실패하면 저장된 값을 유지한다', async () => {
    store(toConsents(true, false));

    consent.startTelemetry();
    await flush();

    expect(mockGetOptionalConsents).toHaveBeenCalledTimes(1);
    expect(getEnabled()).toEqual({ analytics: true, sentry: false });
    expect(readStore()).toEqual(toConsents(true, false));
  });
});

describe('저장 실패', () => {
  it('로그아웃 때 지우지 못한 값을 다른 계정에 쓰지 않는다', async () => {
    mockGetOptionalConsents.mockResolvedValueOnce(toConsents(true, true));
    consent.startTelemetry();
    await flush();
    jest
      .mocked(SecureStore.deleteItemAsync)
      .mockRejectedValue(new Error('keychain'));
    logOut();
    mockSession.memberId = '22';
    logIn();
    await flush();
    expect(readStore()).toEqual(toConsents(true, true));

    consent.startTelemetry();
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
    jest
      .mocked(SecureStore.deleteItemAsync)
      .mockImplementation(async (key) => void mockStore.delete(key));
  });

  it('철회를 저장하지 못하면 이전 동의를 지워 다시 켜지지 않게 한다', async () => {
    store(toConsents(true, true));
    consent.startTelemetry();
    await flush();
    jest
      .mocked(SecureStore.setItemAsync)
      .mockRejectedValueOnce(new Error('keychain'))
      .mockRejectedValueOnce(new Error('keychain'));
    mockUpdateOptionalConsents.mockResolvedValue(toConsents(true, false));
    await consent.changeOptionalConsents({ isErrorAnalyticsAgreed: false });
    await flush();
    expect(readStore()).toBeNull();

    consent.startTelemetry();
    await flush();

    expect(getEnabled().sentry).toBe(false);
  });
});

describe('로그인과 로그아웃', () => {
  it('로그인하면 조회하고 같은 시점의 조회는 하나로 합친다', async () => {
    mockSession.isStored = false;
    consent.startTelemetry();
    await flush();
    mockGetOptionalConsents.mockResolvedValue(toConsents(true, false));

    logIn();
    const isSynced = await consent.syncTelemetryConsents();

    expect(isSynced).toBe(true);
    expect(mockGetOptionalConsents).toHaveBeenCalledTimes(1);
    expect(getEnabled()).toEqual({ analytics: true, sentry: false });
  });

  it('로그아웃하면 둘 다 끄고 저장된 값을 지운다', async () => {
    mockGetOptionalConsents.mockResolvedValue(toConsents(true, true));
    consent.startTelemetry();
    await flush();

    logOut();
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
    expect(readStore()).toBeNull();
  });

  it('조회 중에 로그아웃하면 늦게 온 응답을 버린다', async () => {
    const response = deferred<OptionalConsents>();
    mockGetOptionalConsents.mockReturnValue(response.promise);
    consent.startTelemetry();
    await flush();

    logOut();
    response.resolve(toConsents(true, true));
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
    expect(readStore()).toBeNull();
  });

  it('계정이 바뀌면 이전 계정의 늦은 응답 대신 새 계정 값을 쓴다', async () => {
    const previous = deferred<OptionalConsents>();
    mockGetOptionalConsents.mockReturnValueOnce(previous.promise);
    consent.startTelemetry();
    await flush();
    const previousSync = consent.syncTelemetryConsents();

    logOut();
    mockGetOptionalConsents.mockResolvedValue(toConsents(false, true));
    logIn();
    await flush();
    previous.resolve(toConsents(true, false));

    await expect(previousSync).resolves.toBe(false);
    expect(getEnabled()).toEqual({ analytics: false, sentry: true });
    expect(readStore()).toEqual(toConsents(false, true));
  });

  it('새 계정의 조회가 실패하면 이전 계정의 값을 쓰지 않는다', async () => {
    mockSession.isStored = false;
    consent.startTelemetry();
    store(toConsents(true, true));

    logIn();
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
    expect(readStore()).toBeNull();
  });
});

describe('동의 변경', () => {
  it('바뀐 값을 바로 반영하고, 먼저 시작한 조회의 응답은 버린다', async () => {
    const stale = deferred<OptionalConsents>();
    store(toConsents(true, true));
    mockGetOptionalConsents.mockReturnValue(stale.promise);
    consent.startTelemetry();
    await flush();
    mockUpdateOptionalConsents.mockResolvedValue(toConsents(true, false));

    await consent.changeOptionalConsents({ isErrorAnalyticsAgreed: false });
    stale.resolve(toConsents(true, true));
    await flush();

    expect(mockUpdateOptionalConsents).toHaveBeenCalledWith({
      isErrorAnalyticsAgreed: false,
    });
    expect(getEnabled()).toEqual({ analytics: true, sentry: false });
    expect(readStore()).toEqual(toConsents(true, false));
  });

  it('철회는 응답을 기다리지 않고 바로 끄고 저장한다', async () => {
    const response = deferred<OptionalConsents>();
    store(toConsents(true, true));
    consent.startTelemetry();
    await flush();
    mockUpdateOptionalConsents.mockReturnValue(response.promise);

    const change = consent.changeOptionalConsents({
      isErrorAnalyticsAgreed: false,
    });
    expect(getEnabled()).toEqual({ analytics: true, sentry: false });
    await flush();
    expect(readStore()).toEqual(toConsents(true, false));

    response.resolve(toConsents(true, false));
    await change;
  });

  it('동의는 서버에 저장된 뒤에 켠다', async () => {
    const response = deferred<OptionalConsents>();
    store(toConsents(false, false));
    consent.startTelemetry();
    await flush();
    mockUpdateOptionalConsents.mockReturnValue(response.promise);

    const change = consent.changeOptionalConsents({
      isErrorAnalyticsAgreed: true,
    });
    await flush();
    expect(getEnabled().sentry).toBe(false);

    response.resolve(toConsents(false, true));
    await change;
    expect(getEnabled().sentry).toBe(true);
  });

  it('철회에 실패하면 서버 값을 확인할 때까지 끈 채로 둔다', async () => {
    store(toConsents(true, true));
    consent.startTelemetry();
    await flush();
    const latest = deferred<OptionalConsents>();
    mockGetOptionalConsents.mockReturnValue(latest.promise);
    mockUpdateOptionalConsents.mockRejectedValue(new Error('offline'));

    await expect(
      consent.changeOptionalConsents({ isErrorAnalyticsAgreed: false }),
    ).rejects.toThrow('offline');
    await flush();
    expect(getEnabled()).toEqual({ analytics: true, sentry: false });

    latest.resolve(toConsents(true, true));
    await flush();
    expect(getEnabled()).toEqual({ analytics: true, sentry: true });
  });

  it('연달아 철회하면 순서대로 보내고 앞선 응답이 다시 켜지 않는다', async () => {
    const first = deferred<OptionalConsents>();
    const second = deferred<OptionalConsents>();
    store(toConsents(true, true));
    consent.startTelemetry();
    await flush();
    mockUpdateOptionalConsents
      .mockReturnValueOnce(first.promise)
      .mockReturnValueOnce(second.promise);

    const changes = [
      consent.changeOptionalConsents({ isErrorAnalyticsAgreed: false }),
      consent.changeOptionalConsents({ isUsageAnalyticsAgreed: false }),
    ];
    await flush();
    expect(mockUpdateOptionalConsents).toHaveBeenCalledTimes(1);

    first.resolve(toConsents(true, false));
    await flush();
    expect(getEnabled()).toEqual({ analytics: false, sentry: false });

    second.resolve(toConsents(false, false));
    await Promise.all(changes);
    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
  });

  it('기다리던 변경은 로그아웃하면 다음 계정으로 보내지 않는다', async () => {
    const first = deferred<OptionalConsents>();
    consent.startTelemetry();
    await flush();
    mockUpdateOptionalConsents.mockReturnValueOnce(first.promise);
    const firstChange = consent.changeOptionalConsents({
      isErrorAnalyticsAgreed: false,
    });
    const secondChange = consent.changeOptionalConsents({
      isUsageAnalyticsAgreed: true,
    });
    await flush();

    logOut();
    logIn();
    first.resolve(toConsents(false, false));

    await firstChange;
    await expect(secondChange).rejects.toThrow();
    expect(mockUpdateOptionalConsents).toHaveBeenCalledTimes(1);
  });

  it('변경 중에 로그아웃하면 응답을 반영하지 않는다', async () => {
    const response = deferred<OptionalConsents>();
    mockUpdateOptionalConsents.mockReturnValue(response.promise);
    consent.startTelemetry();
    const change = consent.changeOptionalConsents({
      isUsageAnalyticsAgreed: true,
    });
    await flush();

    logOut();
    response.resolve(toConsents(true, true));
    await change;
    await flush();

    expect(getEnabled()).toEqual({ analytics: false, sentry: false });
    expect(readStore()).toBeNull();
  });
});

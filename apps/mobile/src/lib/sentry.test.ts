import * as Sentry from '@sentry/react-native';

import { AxiosError, type AxiosResponse } from 'axios';
import { z } from 'zod';

import { SessionExpiredError } from '@/features/auth/services/tokenRefresh';
import { reportError, setSentryEnabled } from '@/lib/sentry';
import { getTelemetryEnvironment } from '@/lib/telemetry';

const mockEnvelopes: unknown[] = [];
let mockUuidCount = 0;

// 실제 SDK를 쓰고 전송만 가로채, SDK가 마지막에 덧붙이는 값까지 검사한다.
jest.mock('@sentry/react-native', () => {
  const actual = jest.requireActual('@sentry/react-native');
  return {
    ...actual,
    close: jest.fn(actual.close),
    init: jest.fn((options) =>
      actual.init({
        ...options,
        transport: () => ({
          send: async (envelope: unknown) => {
            mockEnvelopes.push(JSON.parse(JSON.stringify(envelope)));
            return {};
          },
          flush: async () => true,
        }),
      }),
    ),
  };
});
jest.mock('@/lib/telemetry', () => ({ getTelemetryEnvironment: jest.fn() }));
jest.mock('expo-crypto', () => ({
  randomUUID: () => `anonymous-${(mockUuidCount += 1)}`,
}));
jest.mock('expo-application', () => ({
  applicationId: 'app.billit.mobile',
  nativeApplicationVersion: '1.2.3',
  nativeBuildVersion: '45',
}));
jest.mock('expo-device', () => ({
  modelId: 'iPhone14,2',
  modelName: 'iPhone 13 Pro',
  deviceName: '단아의 iPhone',
  osName: 'iOS',
  osVersion: '18.0',
}));
jest.mock('expo-updates', () => ({ updateId: 'update-1' }));

const DSN = 'https://public@o0.ingest.us.sentry.io/0';
const originalDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

type SentEvent = Sentry.Event & { sdk: { settings?: unknown } };
type SentEnvelope = [Record<string, unknown>, [{ type: string }, SentEvent][]];

async function flush() {
  for (let i = 0; i < 10; i += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

function getSentEvents() {
  return (mockEnvelopes as SentEnvelope[]).flatMap(([, items]) =>
    items.map(([, event]) => event),
  );
}

beforeEach(async () => {
  setSentryEnabled(false);
  await flush();
  jest.clearAllMocks();
  mockEnvelopes.length = 0;
  process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
  jest.mocked(getTelemetryEnvironment).mockReturnValue('preview');
});

afterAll(() => {
  setSentryEnabled(false);
  process.env.EXPO_PUBLIC_SENTRY_DSN = originalDsn;
});

describe('켜고 끄기', () => {
  it('네이티브 수집, 세션, 행동 기록, 성능 추적을 끈 채로 시작한다', () => {
    setSentryEnabled(true);

    const options = jest.mocked(Sentry.init).mock.calls[0][0];
    expect(options).toMatchObject({
      dsn: DSN,
      environment: 'preview',
      sendDefaultPii: false,
      enableNative: false,
      enableAutoSessionTracking: false,
      sendClientReports: false,
      attachScreenshot: false,
      attachViewHierarchy: false,
      maxBreadcrumbs: 0,
      defaultIntegrations: false,
    });
    expect(options).not.toHaveProperty('tracesSampleRate');
    expect(options).not.toHaveProperty('replaysSessionSampleRate');
  });

  it('이미 켜져 있으면 다시 초기화하지 않는다', () => {
    setSentryEnabled(true);
    setSentryEnabled(true);

    expect(Sentry.init).toHaveBeenCalledTimes(1);
  });

  it('수집 대상 채널이 아니거나 DSN이 없으면 켜지 않는다', () => {
    jest.mocked(getTelemetryEnvironment).mockReturnValue(null);
    setSentryEnabled(true);

    jest.mocked(getTelemetryEnvironment).mockReturnValue('preview');
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;
    setSentryEnabled(true);

    expect(Sentry.init).not.toHaveBeenCalled();
  });

  it('오류가 없으면 아무것도 보내지 않는다', async () => {
    setSentryEnabled(true);
    await flush();
    setSentryEnabled(false);
    await flush();

    expect(mockEnvelopes).toEqual([]);
  });

  it('끈 뒤에는 아직 닫히지 않은 클라이언트로도 보내지 않는다', async () => {
    setSentryEnabled(true);
    const client = Sentry.getClient();
    setSentryEnabled(false);
    client?.captureException(new Error('닫히는 중'));
    Sentry.captureException(new Error('닫히는 중'));
    await flush();
    Sentry.captureException(new Error('닫힌 뒤'));
    await flush();

    expect(Sentry.close).toHaveBeenCalledTimes(1);
    expect(mockEnvelopes).toEqual([]);
  });

  it('바로 다시 켜면 새 임시 ID로 보내고 이전 클라이언트의 오류는 버린다', async () => {
    setSentryEnabled(true);
    const previousClient = Sentry.getClient();
    Sentry.captureException(new TypeError('첫 계정'));
    setSentryEnabled(false);
    setSentryEnabled(true);
    previousClient?.captureException(new SyntaxError('이전 계정'));
    Sentry.captureException(new RangeError('다음 계정'));
    await flush();

    const events = getSentEvents();
    expect(events.map((event) => event.exception?.values?.[0]?.type)).toEqual([
      'TypeError',
      'RangeError',
    ]);
    expect(events[0].user?.id).toMatch(/^anonymous-\d+$/);
    expect(events[1].user?.id).toMatch(/^anonymous-\d+$/);
    expect(events[0].user?.id).not.toBe(events[1].user?.id);
  });
});

describe('늦게 보고된 Promise 오류', () => {
  function captureRejection(error: Error) {
    Sentry.captureException(error, {
      originalException: error,
      mechanism: { handled: true, type: 'onunhandledrejection' },
    });
  }

  afterEach(() => jest.restoreAllMocks());

  it('다시 켠 직후에는 꺼진 동안 난 오류일 수 있어 버린다', async () => {
    const now = jest.spyOn(performance, 'now').mockReturnValue(10_000);
    setSentryEnabled(true);
    captureRejection(new TypeError('꺼진 동안'));
    reportError(new SyntaxError('켜진 뒤'));
    now.mockReturnValue(12_500);
    captureRejection(new RangeError('켜진 뒤'));
    await flush();

    expect(
      getSentEvents().map((event) => event.exception?.values?.[0]?.type),
    ).toEqual(['SyntaxError', 'RangeError']);
  });
});

describe('전송 내용', () => {
  const SECRETS = [
    'user@billit.kr',
    'secret-token',
    'trip-9f3c',
    '48000',
    'member-77',
    '단아',
    'console-secret',
    'touch-secret',
    'ABC123',
    'attached-secret',
  ];

  async function captureWithSecrets() {
    setSentryEnabled(true);
    Sentry.setUser({ id: 'member-77', email: 'user@billit.kr' });
    Sentry.setTag('trip', 'trip-9f3c');
    Sentry.setExtra('amount', 48000);
    Sentry.setContext('profile', { nickname: '단아' });
    Sentry.addBreadcrumb({ category: 'console', message: 'console-secret' });
    Sentry.addBreadcrumb({ category: 'touch', message: 'touch-secret' });
    const error = Object.assign(
      new TypeError(
        'user@billit.kr https://api.billit.kr/trips/trip-9f3c?code=ABC123',
      ),
      {
        config: { headers: { Authorization: 'Bearer secret-token' } },
        cause: new Error('member-77'),
      },
    );
    Sentry.captureException(error, {
      extra: { amount: 48000 },
      attachments: [{ filename: 'receipt.txt', data: 'attached-secret' }],
    } as never);
    await flush();
    Sentry.setUser(null);
    Sentry.setTag('trip', undefined);
    Sentry.setExtra('amount', undefined);
    Sentry.setContext('profile', null);
  }

  it('전송 데이터 전체에 개인정보와 추적 ID가 없다', async () => {
    await captureWithSecrets();

    expect(mockEnvelopes).toHaveLength(1);
    const sent = JSON.stringify(mockEnvelopes);
    SECRETS.forEach((secret) => expect(sent).not.toContain(secret));
    expect(sent).not.toMatch(/trace_id|ip_address|breadcrumbs|"extra"/);
    expect((mockEnvelopes as SentEnvelope[])[0][1]).toHaveLength(1);
  });

  it('허용한 항목만 보낸다', async () => {
    await captureWithSecrets();

    const [event] = getSentEvents();
    expect(Object.keys(event).sort()).toEqual(
      [
        'contexts',
        'dist',
        'environment',
        'event_id',
        'exception',
        'level',
        'platform',
        'release',
        'sdk',
        'tags',
        'timestamp',
        'user',
      ].sort(),
    );
    expect(event).toMatchObject({
      platform: 'javascript',
      environment: 'preview',
      release: 'app.billit.mobile@1.2.3+45',
      dist: '45',
      tags: { update_id: 'update-1' },
      contexts: {
        app: { app_version: '1.2.3', app_build: '45' },
        device: { model: 'iPhone14,2' },
        os: { name: 'iOS', version: '18.0' },
      },
    });
    expect(Object.keys(event.user ?? {})).toEqual(['id']);
    const exception = event.exception?.values?.[0];
    expect(exception?.type).toBe('TypeError');
    expect(exception).not.toHaveProperty('value');
    expect(exception?.stacktrace?.frames?.length).toBeGreaterThan(0);
  });

  it('IP로 위치를 추정하지 말라는 설정을 함께 보낸다', async () => {
    await captureWithSecrets();

    expect(getSentEvents()[0].sdk.settings).toEqual({ infer_ip: 'never' });
  });
});

describe('reportError', () => {
  function httpError(status: number, url: string) {
    return new AxiosError(
      'user@billit.kr',
      AxiosError.ERR_BAD_RESPONSE,
      {
        url,
        method: 'get',
        params: { code: 'ABC123' },
        data: '{"amount":48000}',
        headers: { Authorization: 'Bearer secret-token' },
      } as never,
      undefined,
      { status, data: { message: '단아' }, headers: {} } as AxiosResponse,
    );
  }

  it('꺼져 있으면 보내지 않는다', async () => {
    reportError(new Error('동의 전'));
    setSentryEnabled(true);
    setSentryEnabled(false);
    reportError(new Error('철회 뒤'));
    await flush();

    expect(mockEnvelopes).toEqual([]);
  });

  it('API 오류는 고정 경로만 담고 요청과 응답 내용을 보내지 않는다', async () => {
    setSentryEnabled(true);
    reportError(httpError(500, '/api/v1/trips/trip-9f3c?code=ABC123'));
    await flush();

    const [event] = getSentEvents();
    expect(event.tags).toEqual({
      http_method: 'GET',
      http_route: '/api/v1/trips/:tripId',
      http_status: '500',
      error_code: 'ERR_BAD_RESPONSE',
      update_id: 'update-1',
    });
    expect(event).not.toHaveProperty('fingerprint');
    expect(JSON.stringify(mockEnvelopes)).not.toMatch(
      /user@billit|ABC123|48000|secret-token|trip-9f3c|단아/,
    );
  });

  it('스키마 오류는 필드 경로와 오류 코드만 담는다', async () => {
    setSentryEnabled(true);
    reportError(
      z.object({ amount: z.enum(['a']) }).safeParse({ amount: '48000' }).error,
    );
    await flush();

    const [event] = getSentEvents();
    expect(event.contexts?.schema).toEqual({
      issues: ['amount:invalid_value'],
    });
    expect(JSON.stringify(mockEnvelopes)).not.toContain('48000');
  });

  it('같은 오류는 여러 곳에서 잡혀도 한 번만 보낸다', async () => {
    setSentryEnabled(true);
    const error = new Error('중복');
    reportError(error);
    reportError(new TypeError('다른 오류'));
    reportError(error);
    Sentry.captureException(error);
    await flush();

    expect(getSentEvents()).toHaveLength(2);
  });

  it('다른 API에서 연달아 난 오류는 각각 보낸다', async () => {
    setSentryEnabled(true);
    ['/api/v1/trips', '/api/v1/me'].forEach((url) =>
      reportError(httpError(500, url)),
    );
    await flush();

    expect(getSentEvents().map((event) => event.tags?.http_route)).toEqual([
      '/api/v1/trips',
      '/api/v1/me',
    ]);
  });

  it('제외 대상은 전역 핸들러로 들어와도 보내지 않는다', async () => {
    setSentryEnabled(true);
    const errors = [httpError(404, '/api/v1/me'), new SessionExpiredError()];
    errors.forEach((error) => reportError(error));
    errors.forEach((error) =>
      Sentry.captureException(error, { originalException: error }),
    );
    await flush();

    expect(mockEnvelopes).toEqual([]);
  });
});

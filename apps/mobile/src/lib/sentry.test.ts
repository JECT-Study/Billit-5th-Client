import * as Sentry from '@sentry/react-native';

import { initSentry, scrubBreadcrumb } from '@/lib/sentry';
import { getTelemetryEnvironment } from '@/lib/telemetry';

jest.mock('@sentry/react-native', () => ({ init: jest.fn() }));
jest.mock('@/lib/telemetry', () => ({ getTelemetryEnvironment: jest.fn() }));

const DSN = 'https://public@o0.ingest.us.sentry.io/0';

describe('initSentry', () => {
  const originalDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EXPO_PUBLIC_SENTRY_DSN = DSN;
    jest.mocked(getTelemetryEnvironment).mockReturnValue('preview');
  });

  afterAll(() => {
    process.env.EXPO_PUBLIC_SENTRY_DSN = originalDsn;
  });

  it('수집 대상 채널이면 환경 이름과 함께 개인정보 없이 초기화한다', () => {
    initSentry();

    expect(Sentry.init).toHaveBeenCalledWith(
      expect.objectContaining({
        dsn: DSN,
        environment: 'preview',
        sendDefaultPii: false,
        attachScreenshot: false,
        attachViewHierarchy: false,
        beforeBreadcrumb: scrubBreadcrumb,
      }),
    );
  });

  it('성능 트레이싱은 켜지 않는다', () => {
    initSentry();

    const options = jest.mocked(Sentry.init).mock.calls[0][0];
    expect(options?.tracesSampleRate).toBeUndefined();
    expect(options?.tracesSampler).toBeUndefined();
  });

  it('수집 대상 채널이 아니면 초기화하지 않는다', () => {
    jest.mocked(getTelemetryEnvironment).mockReturnValue(null);

    initSentry();

    expect(Sentry.init).not.toHaveBeenCalled();
  });

  it('DSN이 없으면 초기화하지 않는다', () => {
    delete process.env.EXPO_PUBLIC_SENTRY_DSN;

    initSentry();

    expect(Sentry.init).not.toHaveBeenCalled();
  });
});

describe('scrubBreadcrumb', () => {
  it('HTTP 요청 기록의 URL에서 쿼리와 해시를 지운다', () => {
    const breadcrumb = {
      category: 'xhr',
      data: {
        method: 'GET',
        url: 'https://api.billit.kr/trips/invitations?code=ABC123#top',
        status_code: 200,
      },
    };

    expect(scrubBreadcrumb(breadcrumb)).toEqual({
      category: 'xhr',
      data: {
        method: 'GET',
        url: 'https://api.billit.kr/trips/invitations',
        status_code: 200,
      },
    });
  });

  it('fetch 요청 기록도 같은 방식으로 지운다', () => {
    const scrubbed = scrubBreadcrumb({
      category: 'fetch',
      data: { url: '/exchange-rates?currency=USD&paidDate=2026-12-10' },
    });

    expect(scrubbed.data?.url).toBe('/exchange-rates');
  });

  it('HTTP 요청이 아닌 기록은 그대로 둔다', () => {
    const breadcrumb = {
      category: 'navigation',
      data: { url: '/trips?tab=past' },
    };

    expect(scrubBreadcrumb(breadcrumb)).toBe(breadcrumb);
  });
});

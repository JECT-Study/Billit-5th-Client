import * as Sentry from '@sentry/react-native';

import { initSentry } from '@/lib/sentry';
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

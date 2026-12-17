import { reportError, setSentryEnabled } from '@/lib/sentry';

jest.mock('@/lib/telemetry', () => ({
  getTelemetryEnvironment: () => 'preview',
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'anonymous-1' }));

const originalDsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const originalFetch = globalThis.fetch;

afterAll(() => {
  setSentryEnabled(false);
  process.env.EXPO_PUBLIC_SENTRY_DSN = originalDsn;
  globalThis.fetch = originalFetch;
});

async function flush() {
  for (let i = 0; i < 10; i += 1) {
    await new Promise<void>((resolve) => setImmediate(resolve));
  }
}

it('끄면 전송 중이던 요청을 취소하고, 다시 켠 뒤의 전송은 막지 않는다', async () => {
  process.env.EXPO_PUBLIC_SENTRY_DSN =
    'https://public@o0.ingest.us.sentry.io/0';
  const signals: AbortSignal[] = [];
  globalThis.fetch = jest.fn(
    (_url: unknown, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        const signal = init?.signal as AbortSignal;
        signals.push(signal);
        signal.addEventListener('abort', () => reject(new Error('aborted')));
      }),
  );

  setSentryEnabled(true);
  reportError(new Error('전송 중 철회'));
  await flush();
  expect(signals.map((signal) => signal.aborted)).toEqual([false]);

  setSentryEnabled(false);
  await flush();
  expect(signals.map((signal) => signal.aborted)).toEqual([true]);

  setSentryEnabled(true);
  reportError(new TypeError('다시 동의한 뒤'));
  await flush();
  expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
});

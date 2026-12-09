import * as Sentry from '@sentry/react-native';

import { getTelemetryEnvironment } from '@/lib/telemetry';

export function initSentry() {
  const environment = getTelemetryEnvironment();
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!environment || !dsn) return;

  Sentry.init({
    dsn,
    environment,
    sendDefaultPii: false,
    // 화면에 금액, 이름이 보이므로 첨부하지 않는다
    attachScreenshot: false,
    attachViewHierarchy: false,
  });
}

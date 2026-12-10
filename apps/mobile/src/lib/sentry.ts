import * as Sentry from '@sentry/react-native';

import { getTelemetryEnvironment } from '@/lib/telemetry';

const HTTP_BREADCRUMB_CATEGORIES = ['xhr', 'fetch'];

function removeUrlQuery(url: string) {
  return url.split(/[?#]/)[0];
}

export function scrubBreadcrumb(breadcrumb: Sentry.Breadcrumb) {
  const url = breadcrumb.data?.url;
  if (
    !HTTP_BREADCRUMB_CATEGORIES.includes(breadcrumb.category ?? '') ||
    typeof url !== 'string'
  ) {
    return breadcrumb;
  }

  return {
    ...breadcrumb,
    data: { ...breadcrumb.data, url: removeUrlQuery(url) },
  };
}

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
    // 초대 코드 같은 쿼리 값이 에러와 함께 나가지 않게 한다
    beforeBreadcrumb: scrubBreadcrumb,
  });
}

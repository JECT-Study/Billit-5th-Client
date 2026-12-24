import * as Sentry from '@sentry/react-native';
import * as Application from 'expo-application';
import { randomUUID } from 'expo-crypto';
import * as Device from 'expo-device';
import * as Updates from 'expo-updates';

import { createErrorReport, type ErrorReport } from '@/lib/errorReport';
import { getTelemetryEnvironment } from '@/lib/telemetry';

const ERROR_TYPE_PATTERN = /^[A-Za-z_$][\w$]{0,63}$/;
const BUNDLE_FILE_PATTERN = /^app:\/\/\/[\w.-]+$/;
const NATIVE_FILES = ['native', '[native code]'];

// SDK는 처리되지 않은 Promise 오류를 최대 2초 뒤에 알린다.
const LATE_REJECTION_WINDOW_MS = 2500;

type CollectionSession = {
  anonymousId: string;
  // 앱 시작과 함께 켜졌으면 그 전에 난 오류가 없어 null
  restartedAt: number | null;
  transportAbort: AbortController;
};

let currentSession: CollectionSession | null = null;
let hasBeenDisabled = false;

// 수집이 꺼져 있을 때 난 오류가 켜진 직후에 보고될 수 있다.
function isLateRejection(
  hint: { mechanism?: { type?: string } },
  session: CollectionSession,
) {
  return (
    session.restartedAt !== null &&
    hint.mechanism?.type === 'onunhandledrejection' &&
    performance.now() - session.restartedAt < LATE_REJECTION_WINDOW_MS
  );
}

function toSafeFileName(fileName: string | undefined) {
  if (!fileName) return undefined;
  return BUNDLE_FILE_PATTERN.test(fileName) || NATIVE_FILES.includes(fileName)
    ? fileName
    : undefined;
}

function toSafeFrame(frame: Sentry.StackFrame): Sentry.StackFrame {
  return {
    filename: toSafeFileName(frame.filename),
    function: frame.function,
    lineno: frame.lineno,
    colno: frame.colno,
    in_app: frame.in_app,
  };
}

function toSafeException(exception: Sentry.Exception): Sentry.Exception {
  const { type, mechanism, stacktrace } = exception;
  return {
    type: type && ERROR_TYPE_PATTERN.test(type) ? type : 'Error',
    mechanism: mechanism && {
      type: mechanism.type,
      handled: mechanism.handled,
    },
    stacktrace: stacktrace && { frames: stacktrace.frames?.map(toSafeFrame) },
  };
}

function toSafeDebugMeta(debugMeta: Sentry.Event['debug_meta']) {
  const images = debugMeta?.images?.flatMap((image) =>
    image.type === 'sourcemap' && toSafeFileName(image.code_file)
      ? [
          {
            type: image.type,
            code_file: image.code_file,
            debug_id: image.debug_id,
          },
        ]
      : [],
  );
  return images?.length ? { images } : undefined;
}

// 새 필드가 생겨도 나가지 않도록, 지우지 않고 허용한 값만으로 이벤트를 새로 만든다.
// 원본 오류 메시지에는 입력값이나 주소가 섞일 수 있어 담지 않는다.
function toSafeEvent(
  event: Sentry.ErrorEvent,
  session: CollectionSession,
  report: ErrorReport,
): Sentry.ErrorEvent {
  return {
    type: undefined,
    event_id: event.event_id,
    timestamp: event.timestamp,
    platform: 'javascript',
    level: event.level,
    environment: event.environment,
    release: event.release,
    dist: event.dist,
    user: { id: session.anonymousId },
    exception: { values: event.exception?.values?.map(toSafeException) },
    debug_meta: toSafeDebugMeta(event.debug_meta),
    tags: {
      ...report.tags,
      ...(Updates.updateId ? { update_id: Updates.updateId } : {}),
    },
    contexts: {
      app: {
        app_version: Application.nativeApplicationVersion ?? undefined,
        app_build: Application.nativeBuildVersion ?? undefined,
      },
      device: { model: Device.modelId ?? Device.modelName ?? undefined },
      os: {
        name: Device.osName ?? undefined,
        version: Device.osVersion ?? undefined,
      },
      ...(report.schemaIssues.length > 0
        ? { schema: { issues: report.schemaIssues } }
        : {}),
    },
  };
}

function getRelease() {
  const { applicationId, nativeApplicationVersion, nativeBuildVersion } =
    Application;
  if (!applicationId || !nativeApplicationVersion || !nativeBuildVersion) {
    return undefined;
  }
  return `${applicationId}@${nativeApplicationVersion}+${nativeBuildVersion}`;
}

function startSentry() {
  const environment = getTelemetryEnvironment();
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (currentSession || !environment || !dsn) return;

  const session: CollectionSession = {
    anonymousId: randomUUID(),
    restartedAt: hasBeenDisabled ? performance.now() : null,
    transportAbort: new AbortController(),
  };
  currentSession = session;

  Sentry.init({
    dsn,
    environment,
    release: getRelease(),
    dist: Application.nativeBuildVersion ?? undefined,
    sendDefaultPii: false,
    // 네이티브 이벤트는 beforeSend를 거치지 않고 고정 설치 ID가 붙는다.
    // TODO: 네이티브에서 개인정보 제거와 동의 철회를 검증한 뒤 켠다.
    enableNative: false,
    enableNativeNagger: false,
    enableAutoSessionTracking: false,
    sendClientReports: false,
    // 화면에 금액, 이름이 보이므로 첨부하지 않는다
    attachScreenshot: false,
    attachViewHierarchy: false,
    maxBreadcrumbs: 0,
    transportOptions: {
      fetchOptions: { signal: session.transportAbort.signal },
    },
    // 기본 통합은 콘솔, 기기, 업데이트 정보를 함께 모으므로 필요한 것만 켠다.
    defaultIntegrations: false,
    integrations: [
      Sentry.reactNativeErrorHandlersIntegration(),
      Sentry.inboundFiltersIntegration(),
      Sentry.dedupeIntegration(),
      Sentry.createReactNativeRewriteFrames(),
    ],
    beforeSend: (event, hint) => {
      // close()는 남은 이벤트를 보낸 뒤에 꺼지므로, 철회 뒤 처리된 이벤트는 여기서 버린다.
      if (currentSession !== session || isLateRejection(hint, session)) {
        return null;
      }
      // 전역 핸들러로 들어온 오류도 같은 기준으로 거른다.
      const report = createErrorReport(hint.originalException);
      if (!report) return null;
      hint.attachments = undefined;
      return toSafeEvent(event, session, report);
    },
  });
}

function stopSentry() {
  hasBeenDisabled = true;
  if (!currentSession) return;
  // 전송 중이던 이벤트가 철회한 뒤 네트워크가 복구될 때 나가지 않게 한다.
  currentSession.transportAbort.abort();
  currentSession = null;
  void Sentry.close();
}

export function setSentryEnabled(isEnabled: boolean) {
  if (isEnabled) startSentry();
  else stopSentry();
}

// 같은 오류 객체를 여러 번 넘겨도 SDK가 한 번만 보낸다.
export function reportError(error: unknown) {
  if (!currentSession) return;
  const report = createErrorReport(error);
  if (!report) return;
  // API 오류는 호출 스택이 같아, 구분값이 없으면 SDK가 다른 API의 오류까지 중복으로 보고 버린다.
  Sentry.captureException(error, {
    fingerprint: [
      '{{ default }}',
      ...Object.values(report.tags),
      ...report.schemaIssues,
    ],
  });
}

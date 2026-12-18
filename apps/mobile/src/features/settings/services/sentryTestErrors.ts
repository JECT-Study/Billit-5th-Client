// Sentry에는 오류 메시지가 가지 않으므로 이름으로 테스트 이벤트를 구분한다.
class SentryTestError extends Error {
  name = 'SentryTestError';
}

export function triggerUnhandledRejection() {
  void Promise.reject(new SentryTestError());
}

// release 빌드에서는 Sentry 전송 뒤 앱이 종료된다.
export function triggerFatalError() {
  setTimeout(() => {
    throw new SentryTestError();
  });
}

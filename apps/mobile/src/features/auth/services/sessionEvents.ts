// 토큰 갱신에 실패해 세션이 끝났을 때 화면(루트 레이아웃)에 알린다
export type SessionEndReason = 'withdrawal';
type SessionExpiredListener = (reason?: SessionEndReason) => void;

const listeners = new Set<SessionExpiredListener>();

export function onSessionExpired(listener: SessionExpiredListener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function notifySessionExpired(reason?: SessionEndReason) {
  listeners.forEach((listener) => listener(reason));
}

// 로그인이나 가입으로 토큰을 저장했을 때 알린다
type SignedInListener = () => void;

const signedInListeners = new Set<SignedInListener>();

export function onSignedIn(listener: SignedInListener) {
  signedInListeners.add(listener);
  return () => {
    signedInListeners.delete(listener);
  };
}

export function notifySignedIn() {
  signedInListeners.forEach((listener) => listener());
}

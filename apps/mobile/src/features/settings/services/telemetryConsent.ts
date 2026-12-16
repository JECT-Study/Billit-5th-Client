import {
  getSessionVersion,
  hasStoredSession,
  hasStoredSessionSync,
} from '@/features/auth/services/authStorage';
import {
  onSessionExpired,
  onSignedIn,
} from '@/features/auth/services/sessionEvents';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';
import {
  getOptionalConsents,
  updateOptionalConsents,
} from '@/features/settings/services/optionalConsentsApi';
import {
  clearStoredConsents,
  readStoredConsents,
  saveStoredConsents,
} from '@/features/settings/services/optionalConsentStorage';
import { setAnalyticsEnabled } from '@/lib/analytics';
import { setSentryEnabled } from '@/lib/sentry';

// 로그인, 로그아웃, 동의 변경 때마다 올린다. 그 전에 시작한 조회의 응답은 버린다.
let consentVersion = 0;
let syncing: Promise<boolean> | null = null;

function applyConsents(consents: OptionalConsents | null) {
  setAnalyticsEnabled(consents?.isUsageAnalyticsAgreed === true);
  setSentryEnabled(consents?.isErrorAnalyticsAgreed === true);
}

function saveAndApplyConsents(consents: OptionalConsents) {
  applyConsents(consents);
  // 저장하지 못해도 이번 실행에는 반영하고, 다음 시작 때 다시 조회한다.
  void saveStoredConsents(consents).catch(() => undefined);
}

function resetConsents() {
  consentVersion += 1;
  syncing = null;
  applyConsents(null);
  void clearStoredConsents().catch(() => undefined);
}

async function loadConsents(): Promise<boolean> {
  const startedVersion = consentVersion;
  const sessionVersion = getSessionVersion();
  try {
    if (!(await hasStoredSession())) return false;
    const consents = await getOptionalConsents();
    if (
      startedVersion !== consentVersion ||
      sessionVersion !== getSessionVersion()
    ) {
      return false;
    }
    saveAndApplyConsents(consents);
    return true;
  } catch {
    return false;
  }
}

// 서버 값을 반영했으면 true. 실패하면 저장된 값을 그대로 둔다.
export function syncTelemetryConsents(): Promise<boolean> {
  if (syncing) return syncing;
  const current = loadConsents().finally(() => {
    if (syncing === current) syncing = null;
  });
  syncing = current;
  return current;
}

export async function changeOptionalConsents(
  changes: Partial<OptionalConsents>,
) {
  const sessionVersion = getSessionVersion();
  const consents = await updateOptionalConsents(changes);
  if (sessionVersion === getSessionVersion()) {
    consentVersion += 1;
    syncing = null;
    saveAndApplyConsents(consents);
  }
  return consents;
}

function readStartupConsents() {
  try {
    return hasStoredSessionSync() ? readStoredConsents() : null;
  } catch {
    return null;
  }
}

export function startTelemetry() {
  applyConsents(readStartupConsents());
  onSessionExpired(resetConsents);
  onSignedIn(() => {
    // 이전 계정의 값이 남아 있으면 조회에 실패했을 때 새 계정에 적용된다.
    resetConsents();
    void syncTelemetryConsents();
  });
  void syncTelemetryConsents();
}

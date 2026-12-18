import {
  getSessionVersion,
  hasStoredSession,
  hasStoredSessionSync,
} from '@/features/auth/services/authStorage';
import {
  onSessionExpired,
  onSignedIn,
} from '@/features/auth/services/sessionEvents';
import { getMemberIdFromAccessToken } from '@/features/expense/shared/currentMember';
import { meKeys } from '@/features/settings/meKeys';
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
import { ExpectedError } from '@/lib/expectedError';
import { queryClient } from '@/lib/queryClient';
import { setSentryEnabled } from '@/lib/sentry';
import { readStoredTokenSync } from '@/lib/tokenStorage';

// 로그인, 로그아웃, 동의 변경 때마다 올린다. 그 전에 시작한 조회의 응답은 버린다.
let consentVersion = 0;
let syncing: Promise<boolean> | null = null;
let appliedConsents: OptionalConsents | null = null;

// 응답마다 전체 동의가 오므로, 순서가 뒤바뀌면 철회한 항목이 다시 켜질 수 있다.
let changeQueue: Promise<unknown> = Promise.resolve();

function getStoredMemberId() {
  try {
    return getMemberIdFromAccessToken(readStoredTokenSync());
  } catch {
    return null;
  }
}

function applyConsents(consents: OptionalConsents | null) {
  appliedConsents = consents;
  setAnalyticsEnabled(consents?.isUsageAnalyticsAgreed === true);
  setSentryEnabled(consents?.isErrorAnalyticsAgreed === true);
}

function saveAndApplyConsents(consents: OptionalConsents) {
  applyConsents(consents);
  queryClient.setQueryData(meKeys.optionalConsents(), consents);
  // 저장하지 못해도 이번 실행에는 반영하고, 다음 시작 때 다시 조회한다.
  void saveStoredConsents(getStoredMemberId(), consents).catch(() => undefined);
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

function withdrawConsents(changes: Partial<OptionalConsents>) {
  const withdrawn = Object.fromEntries(
    Object.entries(changes).filter(([, isAgreed]) => isAgreed === false),
  );
  if (!appliedConsents || Object.keys(withdrawn).length === 0) return;
  saveAndApplyConsents({ ...appliedConsents, ...withdrawn });
}

function requestChange(
  changes: Partial<OptionalConsents>,
  sessionVersion: number,
) {
  const request = changeQueue.then(() => {
    if (sessionVersion !== getSessionVersion()) {
      throw new ExpectedError('동의를 바꾸기 전에 로그아웃했습니다.');
    }
    return updateOptionalConsents(changes);
  });
  changeQueue = request.catch(() => undefined);
  return request;
}

// 철회는 응답을 기다리지 않고 바로 반영하고, 동의는 서버에 저장된 뒤에 반영한다.
export async function changeOptionalConsents(
  changes: Partial<OptionalConsents>,
) {
  const sessionVersion = getSessionVersion();
  consentVersion += 1;
  syncing = null;
  const changeVersion = consentVersion;
  const isLatest = () =>
    changeVersion === consentVersion && sessionVersion === getSessionVersion();
  withdrawConsents(changes);

  try {
    const consents = await requestChange(changes, sessionVersion);
    if (isLatest()) {
      // 이 요청이 끝나기 전에 시작한 조회의 응답도 버린다.
      consentVersion += 1;
      syncing = null;
      saveAndApplyConsents(consents);
    }
    return consents;
  } catch (error) {
    // 응답만 받지 못했을 수 있어 이전 값으로 되돌리지 않고 서버 값을 확인한다.
    if (isLatest()) void syncTelemetryConsents();
    throw error;
  }
}

function readStartupConsents() {
  try {
    return hasStoredSessionSync()
      ? readStoredConsents(getStoredMemberId())
      : null;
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

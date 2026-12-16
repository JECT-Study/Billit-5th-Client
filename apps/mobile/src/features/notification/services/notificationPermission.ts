import { Platform } from 'react-native';

import { getNotifications } from '@/features/notification/services/notificationApi';
import {
  hasCreatedExpense,
  hasRequestedPermission,
  saveExpenseCreated,
  savePermissionRequested,
} from '@/features/notification/services/notificationPermissionStorage';
import { isSignedIn } from '@/features/notification/services/notificationSession';
import { registerPushToken } from '@/features/notification/services/pushTokenRegistration';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '@/lib/pushNotifications';

export type NotificationPermissionState = 'granted' | 'denied' | 'notRequested';

// Android 13부터 권한 창이 생겼다. 그 전에는 설치하면 켜져 있고 OS 설정에서만 끌 수 있다.
const ANDROID_PERMISSION_DIALOG_VERSION = 33;
const NOTIFICATION_LOOKUP_SIZE = 100;

export async function getNotificationPermissionState(): Promise<NotificationPermissionState> {
  const {
    status,
    granted: isGranted,
    canAskAgain,
  } = await getNotificationPermission();
  if (status === 'granted') return 'granted';
  if (Platform.OS !== 'android') {
    return status === 'undetermined' ? 'notRequested' : 'denied';
  }
  // Android는 아직 묻지 않았을 때도 denied로 와서 요청 기록을 함께 본다.
  const canShowDialog =
    Number(Platform.Version) >= ANDROID_PERMISSION_DIALOG_VERSION &&
    !isGranted &&
    canAskAgain;
  return canShowDialog && !(await hasRequestedPermission())
    ? 'notRequested'
    : 'denied';
}

// 지출 등록 알림은 기록한 사람을 뺀 결제자와 부담자에게만 온다.
async function isIncludedInExpense() {
  const { data } = await getNotifications({ size: NOTIFICATION_LOOKUP_SIZE });
  return data.some(({ type }) => type === 'EXPENSE_CREATED');
}

async function requestIfNeeded() {
  if (Platform.OS === 'web' || !(await isSignedIn())) return;
  if ((await getNotificationPermissionState()) !== 'notRequested') return;
  if (!(await hasCreatedExpense()) && !(await isIncludedInExpense())) return;

  const { status } = await requestNotificationPermission();
  await savePermissionRequested();
  if (status === 'granted') void registerPushToken();
}

let pendingRequest: Promise<void> | null = null;

export function requestNotificationPermissionIfNeeded(): Promise<void> {
  // 권한 창이 떠 있는 동안 앱 상태가 바뀌어 다시 불려도 한 번만 묻는다.
  pendingRequest ??= requestIfNeeded()
    // 확인하지 못했으면 다음에 앱을 열 때 다시 확인한다.
    .catch(() => undefined)
    .finally(() => {
      pendingRequest = null;
    });
  return pendingRequest;
}

export async function requestNotificationPermissionAfterExpenseCreated() {
  await saveExpenseCreated().catch(() => undefined);
  await requestNotificationPermissionIfNeeded();
}

// 권한 창이 떠 있으면 답하고 기록이 남을 때까지 기다린 뒤 확인한다.
export async function isNotificationTurnedOff(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await pendingRequest;
  return (await getNotificationPermissionState()) === 'denied';
}

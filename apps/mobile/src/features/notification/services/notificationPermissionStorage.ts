import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const SETTLEMENT_CONFIRMED_KEY = 'billit.hasConfirmedSettlement';
const PERMISSION_REQUESTED_KEY = 'billit.hasRequestedNotificationPermission';
const SAVED_VALUE = 'true';

// 기기에 한 번만 묻기 위한 기록이라 로그아웃해도 남겨 둔다. 웹은 권한을 묻지 않아 저장하지 않는다.
async function saveFlag(key: string) {
  if (Platform.OS === 'web') return;
  await SecureStore.setItemAsync(key, SAVED_VALUE);
}

async function hasFlag(key: string) {
  if (Platform.OS === 'web') return false;
  return (await SecureStore.getItemAsync(key)) === SAVED_VALUE;
}

export function saveSettlementConfirmed() {
  return saveFlag(SETTLEMENT_CONFIRMED_KEY);
}

export function hasConfirmedSettlement() {
  return hasFlag(SETTLEMENT_CONFIRMED_KEY);
}

export function savePermissionRequested() {
  return saveFlag(PERMISSION_REQUESTED_KEY);
}

export function hasRequestedPermission() {
  return hasFlag(PERMISSION_REQUESTED_KEY);
}

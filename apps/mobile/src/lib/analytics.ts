import {
  getAnalytics,
  logEvent,
  logScreenView,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
} from '@react-native-firebase/analytics';
import { useSegments } from 'expo-router';
import { useEffect } from 'react';

import { getTelemetryEnvironment } from '@/lib/telemetry';

type LoginMethod = 'google' | 'kakao' | 'apple';
export type ExpenseEntryMethod = 'manual' | 'receipt' | 'quick';
export type ExpenseSplitMethod = 'equal' | 'itemized';
export type ExpenseErrorType = 'network' | 'validation' | 'server' | 'unknown';
type PaymentMethod = 'cash' | 'card' | 'travel_card';
export type SettlementType = 'krw_unified' | 'by_currency';
export type ShareMethod = 'save_image' | 'share_image';

export type AnalyticsEvents = {
  sign_up: { method?: LoginMethod };
  create_trip: { participant_count: number };
  join_trip: { join_method: 'invite_code' };
  confirm_trip: { participant_count: number };
  start_expense: { entry_method: ExpenseEntryMethod };
  complete_expense: {
    entry_method: ExpenseEntryMethod;
    split_method: ExpenseSplitMethod;
    elapsed_sec: number;
  };
  fail_expense: {
    entry_method: ExpenseEntryMethod;
    error_type: ExpenseErrorType;
  };
  complete_ocr: { elapsed_sec: number };
  change_exchange_rate: { payment_method: PaymentMethod };
  start_settlement: { expense_count: number };
  view_settlement_preview: { expense_count: number };
  confirm_settlement: { settlement_type: SettlementType; elapsed_sec: number };
  view_settlement_statement: { settlement_type: SettlementType };
  share_settlement_statement: { share_method: ShareMethod };
  confirm_receipt_payment: { settlement_type: SettlementType };
  complete_settlement: { settlement_type: SettlementType; elapsed_sec: number };
};

type TrackEventArgs<Name extends keyof AnalyticsEvents> =
  AnalyticsEvents[Name] extends undefined
    ? [name: Name]
    : [name: Name, params: AnalyticsEvents[Name]];

let isCollecting = false;

// Firebase가 수집 여부를 기기에 기억하므로 끌 때도 명시적으로 알린다.
export function setAnalyticsEnabled(isEnabled: boolean) {
  if (getTelemetryEnvironment() === null) return;

  const hasBeenCollecting = isCollecting;
  isCollecting = isEnabled;
  setAnalyticsCollectionEnabled(getAnalytics(), isEnabled).catch(
    (error: unknown) => {
      console.warn('분석 수집 설정을 바꾸지 못했습니다.', error);
    },
  );
  // 철회하면 기기에 남은 식별자와 보내지 않은 이벤트도 지운다. 처음부터 꺼져 있던 경우는 지울 것이 없다.
  if (hasBeenCollecting && !isEnabled) {
    resetAnalyticsData(getAnalytics()).catch((error: unknown) => {
      console.warn('분석 데이터를 초기화하지 못했습니다.', error);
    });
  }
}

export function trackEvent<Name extends keyof AnalyticsEvents>(
  ...[name, params]: TrackEventArgs<Name>
) {
  if (!isCollecting) return;

  logEvent(getAnalytics(), name as string, params);
}

export function toElapsedSec(startedAt: number) {
  return Math.round((Date.now() - startedAt) / 1000);
}

export function toScreenName(segments: readonly string[]) {
  const path = segments
    .filter((segment) => !(segment.startsWith('(') && segment.endsWith(')')))
    .join('/');

  return `/${path}`;
}

export function trackScreenView(screenName: string) {
  if (!isCollecting) return;

  logScreenView(getAnalytics(), {
    screen_name: screenName,
    screen_class: screenName,
  }).catch((error: unknown) => {
    console.warn('화면 기록을 보내지 못했습니다.', error);
  });
}

export function useScreenTracking() {
  const screenName = toScreenName(useSegments());

  useEffect(() => {
    trackScreenView(screenName);
  }, [screenName]);
}

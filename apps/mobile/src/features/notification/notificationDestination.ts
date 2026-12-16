import type { Href } from 'expo-router';

import type { Notification } from '@/features/notification/notificationSchema';

export const TRIP_UNAVAILABLE_MESSAGE = '더 이상 참여하지 않는 여행방이에요.';

export type NotificationTarget = Pick<
  Notification,
  'type' | 'tripId' | 'isTripAvailable'
> & {
  settlementId?: string | null;
  expenseId?: string | null;
};

export type NotificationDestination =
  { kind: 'screen'; href: Href } | { kind: 'toast'; message: string };

export function getNotificationDestination({
  type,
  tripId,
  settlementId,
  expenseId,
  isTripAvailable,
}: NotificationTarget): NotificationDestination | null {
  if (type === 'EXPENSE_CREATED') {
    if (!isTripAvailable)
      return { kind: 'toast', message: TRIP_UNAVAILABLE_MESSAGE };
    if (!expenseId) return null;
    return {
      kind: 'screen',
      href: {
        pathname: '/trips/[tripId]/expenses/[expenseId]',
        params: { tripId, expenseId },
      },
    };
  }
  if (type === 'SETTLEMENT_CANCELED' && isTripAvailable) {
    return {
      kind: 'screen',
      href: {
        pathname: '/trips/[tripId]',
        params: {
          tripId,
          recordTab: 'SETTLEMENT',
          settlementStatus: 'CANCELED',
        },
      },
    };
  }
  if (!settlementId) return null;
  return {
    kind: 'screen',
    href: {
      pathname: '/my/settlement-statements/[settlementId]',
      params: { settlementId },
    },
  };
}

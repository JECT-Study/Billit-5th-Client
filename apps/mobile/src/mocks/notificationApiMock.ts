import type { AxiosAdapter, InternalAxiosRequestConfig } from 'axios';

import type {
  Notification,
  NotificationType,
} from '@/features/notification/notificationSchema';
import { apiClient } from '@/lib/api';
import { toApiError, toResponse } from '@/mocks/mockHttp';
import { findMockTrip } from '@/mocks/tripApiMock';

// 이동한 화면이 열리도록 정산·지출 목(settlementApiMock, expenseApiMock)에 있는 ID를 쓴다.
const MOCK_TRIP_ID = 'trip-ongoing';
const PAST_NOTIFICATION_COUNT = 20;

type MockNotification = Omit<Notification, 'message'>;
type MockNotificationInput = {
  type: NotificationType;
  targetId: string;
  hours: number;
  isTripAvailable?: boolean;
  isRead?: boolean;
  // 받았어요를 누르거나 지출을 등록한 참여자
  actorName?: string;
};

let nextNotificationId = 1000;

function createNotification({
  type,
  targetId,
  hours,
  isTripAvailable = true,
  isRead = false,
  actorName = '민지',
}: MockNotificationInput): MockNotification & { actorName: string } {
  nextNotificationId -= 1;
  const isExpense = type === 'EXPENSE_CREATED';
  return {
    notificationId: String(nextNotificationId),
    type,
    tripId: MOCK_TRIP_ID,
    settlementId: isExpense ? null : targetId,
    expenseId: isExpense ? targetId : null,
    isTripAvailable,
    isRead,
    createdAt: new Date(Date.now() - hours * 60 * 60 * 1000).toISOString(),
    actorName,
  };
}

const mockNotifications = [
  createNotification({
    type: 'SETTLEMENT_REQUESTED',
    targetId: 'settlement-krw',
    hours: 1,
  }),
  createNotification({
    type: 'TRANSFER_RECEIVED',
    targetId: 'settlement-by-currency',
    hours: 2,
  }),
  createNotification({
    type: 'EXPENSE_CREATED',
    targetId: 'expense-krw',
    hours: 3,
  }),
  createNotification({
    type: 'EXPENSE_CREATED',
    targetId: 'expense-manual-usd',
    hours: 4,
    actorName: '나간 회원 1',
  }),
  createNotification({
    type: 'SETTLEMENT_CANCELED',
    targetId: 'settlement-canceled',
    hours: 23,
    isRead: true,
  }),
  // 여기부터 4건은 나간 여행의 알림
  createNotification({
    type: 'SETTLEMENT_REQUESTED',
    targetId: 'settlement-received',
    hours: 25,
    isTripAvailable: false,
  }),
  createNotification({
    type: 'SETTLEMENT_CANCELED',
    targetId: 'settlement-canceled',
    hours: 49,
    isTripAvailable: false,
  }),
  createNotification({
    type: 'TRANSFER_RECEIVED',
    targetId: 'settlement-deleted-records',
    hours: 50,
    isTripAvailable: false,
    isRead: true,
    actorName: '탈퇴한 사용자 1',
  }),
  createNotification({
    type: 'EXPENSE_CREATED',
    targetId: 'expense-auto-usd',
    hours: 73,
    isTripAvailable: false,
  }),
  // 20건이 넘어 페이지가 나뉘도록 지난 알림을 채운다.
  ...Array.from({ length: PAST_NOTIFICATION_COUNT }, (_, index) =>
    createNotification({
      type: 'SETTLEMENT_REQUESTED',
      targetId: `settlement-past-${index + 1}`,
      hours: (index + 5) * 24,
      isRead: index > 0,
    }),
  ),
];

function toMessage(
  type: NotificationType,
  tripName: string,
  actorName: string,
) {
  switch (type) {
    case 'SETTLEMENT_REQUESTED':
      return `[${tripName}] 정산이 확정됐어요. 내 정산서를 확인해 주세요.`;
    case 'SETTLEMENT_CANCELED':
      return `[${tripName}] 정산이 취소됐어요.`;
    case 'TRANSFER_RECEIVED':
      return `[${tripName}] ${actorName}님이 받았어요를 눌렀어요.`;
    case 'EXPENSE_CREATED':
      return `[${tripName}] ${actorName}님이 새 지출을 등록했어요.`;
  }
}

function handleList(config: InternalAxiosRequestConfig) {
  const page = Number(config.params?.page ?? 0);
  const size = Number(config.params?.size ?? 20);
  const start = page * size;
  const data = mockNotifications
    .slice(start, start + size)
    .map(({ actorName, ...notification }): Notification => ({
      ...notification,
      message: toMessage(
        notification.type,
        findMockTrip(notification.tripId)?.name ?? '',
        actorName,
      ),
    }));
  return toResponse(config, {
    data,
    page: {
      page,
      size,
      totalElements: mockNotifications.length,
      hasNext: start + size < mockNotifications.length,
    },
  });
}

function handleRead(
  config: InternalAxiosRequestConfig,
  notificationId: string,
) {
  const notification = mockNotifications.find(
    (item) => item.notificationId === notificationId,
  );
  if (!notification) {
    throw toApiError(
      config,
      404,
      'COMMON_NOT_FOUND',
      '알림을 찾을 수 없습니다.',
    );
  }
  notification.isRead = true;
  return toResponse(config, undefined, 204);
}

const listPath = '/api/v1/me/notifications';
const unreadCountPath = `${listPath}/unread-count`;
const readAllPath = `${listPath}/read`;
const readPathPattern = /^\/api\/v1\/me\/notifications\/([^/]+)\/read$/;

const notificationMockAdapter: AxiosAdapter = async (config) => {
  const url = config.url ?? '';

  if (url === listPath) return handleList(config);
  if (url === unreadCountPath) {
    const unreadCount = mockNotifications.filter((item) => !item.isRead).length;
    return toResponse(config, { data: { unreadCount } });
  }
  if (url === readAllPath) {
    for (const notification of mockNotifications) notification.isRead = true;
    return toResponse(config, undefined, 204);
  }
  const [, notificationId = ''] = url.match(readPathPattern) ?? [];
  return handleRead(config, decodeURIComponent(notificationId));
};

function isNotificationRequest(config: InternalAxiosRequestConfig) {
  const url = config.url ?? '';
  const method = config.method?.toLowerCase();

  if (method === 'get') return url === listPath || url === unreadCountPath;
  return (
    method === 'post' && (url === readAllPath || readPathPattern.test(url))
  );
}

let isEnabled = false;

export function enableNotificationApiMocking() {
  if (isEnabled) return;

  apiClient.interceptors.request.use((config) => {
    if (isNotificationRequest(config)) config.adapter = notificationMockAdapter;
    return config;
  });
  isEnabled = true;
}

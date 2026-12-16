import {
  collectNotifications,
  type NotificationListData,
} from './notificationCache';
import type { Notification } from './notificationSchema';

function createNotification(notificationId: string): Notification {
  return {
    notificationId,
    type: 'EXPENSE_CREATED',
    message: '[오사카 여행] 민지님이 새 지출을 등록했어요.',
    tripId: '10',
    settlementId: null,
    expenseId: '20',
    isTripAvailable: true,
    isRead: false,
    createdAt: '2026-12-10T09:00:00Z',
  };
}

it('페이지가 밀려 두 번 온 알림은 한 번만 남기고 순서를 지킨다', () => {
  const page = { page: 0, size: 2, totalElements: 3, hasNext: true };
  const data: NotificationListData = {
    pages: [
      { data: [createNotification('3'), createNotification('2')], page },
      { data: [createNotification('2'), createNotification('1')], page },
    ],
    pageParams: [0, 1],
  };
  expect(collectNotifications(data).map((item) => item.notificationId)).toEqual(
    ['3', '2', '1'],
  );
});

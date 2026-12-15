import type { NotificationType } from '@/features/notification/notificationSchema';

const DAY_MS = 24 * 60 * 60 * 1000;

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  SETTLEMENT_REQUESTED: '정산 요청',
  SETTLEMENT_CANCELED: '정산 취소',
  TRANSFER_RECEIVED: '받았어요',
  EXPENSE_CREATED: '지출 등록',
};

export function formatNotificationTime(createdAt: string, now: number) {
  const date = new Date(createdAt);
  const elapsed = now - date.getTime();
  if (elapsed >= DAY_MS) return `${Math.floor(elapsed / DAY_MS)}일 전`;
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

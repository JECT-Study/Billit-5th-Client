import type { NotificationType } from '@/features/notification/notificationSchema';

const DAY_MS = 24 * 60 * 60 * 1000;

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
  SETTLEMENT_REQUESTED: '정산 요청',
  SETTLEMENT_CANCELED: '정산 취소',
  TRANSFER_RECEIVED: '받았어요',
  EXPENSE_CREATED: '지출 등록',
};

function getStartOfDay(date: Date) {
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ).getTime();
}

export function formatNotificationTime(createdAt: string, now: number) {
  const date = new Date(createdAt);
  // 서머타임으로 하루가 23시간이나 25시간이어도 날짜 수가 맞도록 반올림한다.
  const days = Math.round(
    (getStartOfDay(new Date(now)) - getStartOfDay(date)) / DAY_MS,
  );
  if (days > 0) return `${days}일 전`;
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

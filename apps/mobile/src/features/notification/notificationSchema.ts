import { z } from 'zod';

import { tripListPageSchema } from '@/features/trip/list/tripListSchema';

export const notificationTypeSchema = z.enum([
  'SETTLEMENT_REQUESTED',
  'SETTLEMENT_CANCELED',
  'TRANSFER_RECEIVED',
  'EXPENSE_CREATED',
]);

const notificationSchema = z.object({
  notificationId: z.string(),
  type: notificationTypeSchema,
  message: z.string(),
  tripId: z.string(),
  settlementId: z.string().nullable(),
  expenseId: z.string().nullable(),
  isTripAvailable: z.boolean(),
  isRead: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});

// 서버에 새 종류가 먼저 배포돼도 목록 전체가 실패하지 않도록 모르는 종류만 뺀다.
function hasKnownType(item: { type: string }) {
  return notificationTypeSchema.safeParse(item.type).success;
}

export const notificationListResponseSchema = z.object({
  data: z
    .array(z.looseObject({ type: z.string() }))
    .transform((items) => items.filter(hasKnownType))
    .pipe(z.array(notificationSchema)),
  page: tripListPageSchema,
});

export const unreadNotificationCountSchema = z.object({
  unreadCount: z.number().int().nonnegative(),
});

export type NotificationType = z.infer<typeof notificationTypeSchema>;
export type Notification = z.infer<typeof notificationSchema>;
export type NotificationListResponse = z.infer<
  typeof notificationListResponseSchema
>;

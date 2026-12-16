import { z } from 'zod';

import { notificationTypeSchema } from '@/features/notification/notificationSchema';

const idSchema = z.string().min(1);

export const pushNotificationSchema = z.object({
  notificationId: idSchema,
  type: notificationTypeSchema,
  tripId: idSchema,
  settlementId: idSchema.optional(),
  expenseId: idSchema.optional(),
});

export type PushNotification = z.infer<typeof pushNotificationSchema>;

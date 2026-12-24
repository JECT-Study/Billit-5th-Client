import { z } from 'zod';

export const notificationSettingsSchema = z.object({
  isSettlementPushEnabled: z.boolean(),
  isReceivedPushEnabled: z.boolean(),
  isExpensePushEnabled: z.boolean(),
});

export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
export type NotificationSettingField = keyof NotificationSettings;

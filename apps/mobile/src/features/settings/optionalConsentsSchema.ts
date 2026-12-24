import { z } from 'zod';

export const optionalConsentsSchema = z.object({
  isOverseasTransferAgreed: z.boolean(),
  isUsageAnalyticsAgreed: z.boolean(),
  isErrorAnalyticsAgreed: z.boolean(),
});

export type OptionalConsents = z.infer<typeof optionalConsentsSchema>;

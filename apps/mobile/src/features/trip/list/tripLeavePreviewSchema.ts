import { z } from 'zod';

export const tripLeavePreviewSchema = z.object({
  unsettledExpenseCount: z.number().int().nonnegative(),
  inProgressSettlementCount: z.number().int().nonnegative(),
});

export type TripLeavePreview = z.infer<typeof tripLeavePreviewSchema>;

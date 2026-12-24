import { z } from 'zod';

import { apiClient } from '@/lib/api';

const previewSchema = z.object({
  incompleteTrips: z.array(
    z.object({
      tripId: z.string(),
      tripName: z.string(),
      incompleteTransferCount: z.number().int().positive(),
    }),
  ),
  affectedCreatedTripIds: z.array(z.string()),
});

export type WithdrawalReason =
  'SETTLEMENT_DONE' | 'NO_CURRENCY' | 'NO_FEATURE' | 'OTHER_SERVICE' | 'ETC';
export type WithdrawalRequest = {
  reasons: WithdrawalReason[];
  otherReasonText?: string;
};

export async function getWithdrawalPreview() {
  const response = await apiClient.get<{ data: unknown }>(
    '/api/v1/me/withdrawal-preview',
  );
  return previewSchema.parse(response.data.data);
}

export async function withdraw(request: WithdrawalRequest) {
  await apiClient.post('/api/v1/me/withdrawal', request);
}

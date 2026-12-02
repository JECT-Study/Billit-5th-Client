import { apiClient } from '@/lib/api';

import { meSchema, type Me } from '@/features/settings/meSchema';

const mePath = '/api/v1/me';

export async function getMe(): Promise<Me> {
  const response = await apiClient.get<{ data: unknown }>(mePath);
  return meSchema.parse(response.data.data);
}

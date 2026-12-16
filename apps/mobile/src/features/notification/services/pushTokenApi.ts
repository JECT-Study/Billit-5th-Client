import { apiClient } from '@/lib/api';

export async function savePushToken(pushToken: string) {
  await apiClient.put('/api/v1/me/push-token', { pushToken });
}

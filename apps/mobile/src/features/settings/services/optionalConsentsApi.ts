import {
  optionalConsentsSchema,
  type OptionalConsents,
} from '@/features/settings/optionalConsentsSchema';
import { apiClient } from '@/lib/api';
import { getClientInfo, type ClientInfo } from '@/lib/clientInfo';

const OPTIONAL_CONSENTS_PATH = '/api/v1/me/optional-consents';

export type UpdateOptionalConsentsRequest = Partial<OptionalConsents> &
  ClientInfo;

export async function getOptionalConsents() {
  const response = await apiClient.get<{ data: unknown }>(
    OPTIONAL_CONSENTS_PATH,
  );
  return optionalConsentsSchema.parse(response.data.data);
}

export async function updateOptionalConsents(
  changes: Partial<OptionalConsents>,
) {
  const request: UpdateOptionalConsentsRequest = {
    ...changes,
    ...getClientInfo(),
  };
  const response = await apiClient.patch<{ data: unknown }>(
    OPTIONAL_CONSENTS_PATH,
    request,
  );
  return optionalConsentsSchema.parse(response.data.data);
}

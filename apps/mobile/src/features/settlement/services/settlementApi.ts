import { apiClient } from '@/lib/api';
import {
  preparationSchema,
  preparationViewSchema,
  preparationLockExpirySchema,
  previewSchema,
  settlementDetailSchema,
  type Preparation,
} from '@/features/settlement/settlementSchema';

export type SettlementMethod = 'KRW_UNIFIED' | 'BY_CURRENCY';
export type PreparationInput =
  | { selectionMode: 'EXPLICIT'; expenseIds: string[] }
  | {
      selectionMode: 'FILTER';
      filter: { fromDate?: string; toDate?: string };
      excludedExpenseIds: string[];
    };

function base(tripId: string, settlementId?: string) {
  const path = `/api/v1/trips/${encodeURIComponent(tripId)}/settlements`;
  return settlementId ? `${path}/${encodeURIComponent(settlementId)}` : path;
}
function headers(lockToken: string) {
  return { 'X-Lock-Token': lockToken };
}

export async function startPreparation(
  tripId: string,
  input: PreparationInput,
) {
  const response = await apiClient.post<{ data: unknown }>(base(tripId), input);
  return preparationSchema.parse(response.data.data);
}
export async function getPreparation(
  tripId: string,
  preparation: Pick<Preparation, 'settlementId' | 'lockToken'>,
) {
  const response = await apiClient.get<{ data: unknown }>(
    `${base(tripId, preparation.settlementId)}/preparation`,
    { headers: headers(preparation.lockToken) },
  );
  return preparationViewSchema.parse(response.data.data);
}
export async function previewSettlement(
  tripId: string,
  preparation: Preparation,
  method: SettlementMethod,
) {
  const response = await apiClient.post<{ data: unknown }>(
    `${base(tripId, preparation.settlementId)}/previews`,
    { settlementMethod: method },
    { headers: headers(preparation.lockToken) },
  );
  return previewSchema.parse(response.data.data);
}
export async function extendPreparation(
  tripId: string,
  preparation: Preparation,
) {
  const response = await apiClient.patch<{ data: unknown }>(
    `${base(tripId, preparation.settlementId)}/preparation-lock`,
    undefined,
    { headers: headers(preparation.lockToken) },
  );
  return preparationLockExpirySchema.parse(response.data.data);
}
export async function cancelPreparation(
  tripId: string,
  preparation: Preparation,
) {
  await apiClient.delete(
    `${base(tripId, preparation.settlementId)}/preparation`,
    { headers: headers(preparation.lockToken) },
  );
}
export async function confirmSettlement(
  tripId: string,
  preparation: Preparation,
  method: SettlementMethod,
) {
  const response = await apiClient.post<{ data: unknown }>(
    `${base(tripId, preparation.settlementId)}/confirm`,
    { settlementMethod: method },
    { headers: headers(preparation.lockToken) },
  );
  return settlementDetailSchema.parse(response.data.data);
}
export async function getSettlementDetail(
  tripId: string,
  settlementId: string,
) {
  const response = await apiClient.get<{ data: unknown }>(
    base(tripId, settlementId),
  );
  return settlementDetailSchema.parse(response.data.data);
}

import { apiClient } from '@/lib/api';
import {
  preparationSchema,
  preparationViewSchema,
  preparationLockExpirySchema,
  previewSchema,
  receiptConfirmationSchema,
  settlementCancellationSchema,
  settlementConfirmationSchema,
  settlementDetailSchema,
  settlementListResponseSchema,
  settlementStatementSchema,
  statementListResponseSchema,
  type Preparation,
  type SettlementMethod,
  type SettlementStatus,
} from '@/features/settlement/settlementSchema';
import { toSettlementStatusQuery } from '@/features/settlement/settlementFilter';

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
  return settlementConfirmationSchema.parse(response.data.data);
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

type TripSettlementsParams = {
  tripId: string;
  status?: SettlementStatus;
  page?: number;
  size?: number;
};

export async function getTripSettlements({
  tripId,
  status,
  page = 0,
  size = 20,
}: TripSettlementsParams) {
  const response = await apiClient.get<unknown>(base(tripId), {
    params: { page, size, ...toSettlementStatusQuery(status) },
  });
  return settlementListResponseSchema.parse(response.data);
}
type MySettlementStatementsParams = {
  tripId: string;
  status?: SettlementStatus;
  page?: number;
  size?: number;
};

export async function getMySettlementStatements({
  tripId,
  status,
  page = 0,
  size = 20,
}: MySettlementStatementsParams) {
  const response = await apiClient.get<unknown>(
    '/api/v1/me/settlement-statements',
    { params: { tripId, page, size, ...toSettlementStatusQuery(status) } },
  );
  return statementListResponseSchema.parse(response.data);
}
export async function getSettlementStatement(
  tripId: string,
  settlementId: string,
  tripMemberId: string,
) {
  const response = await apiClient.get<{ data: unknown }>(
    `${base(tripId, settlementId)}/statements/${encodeURIComponent(tripMemberId)}`,
  );
  return settlementStatementSchema.parse(response.data.data);
}
export async function getMySettlementStatement(settlementId: string) {
  const response = await apiClient.get<{ data: unknown }>(
    `/api/v1/me/settlement-statements/${encodeURIComponent(settlementId)}`,
  );
  return settlementStatementSchema.parse(response.data.data);
}
export async function cancelSettlement(tripId: string, settlementId: string) {
  const response = await apiClient.post<{ data: unknown }>(
    `${base(tripId, settlementId)}/cancel`,
  );
  return settlementCancellationSchema.parse(response.data.data);
}
export async function receiveTransfer(
  tripId: string,
  settlementId: string,
  transferId: string,
) {
  const response = await apiClient.post<{ data: unknown }>(
    `${base(tripId, settlementId)}/transfers/${encodeURIComponent(transferId)}/receipt-confirmation`,
  );
  return receiptConfirmationSchema.parse(response.data.data);
}

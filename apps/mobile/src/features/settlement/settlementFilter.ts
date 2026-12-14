import type { SettlementStatus } from '@/features/settlement/settlementSchema';

export type SettlementFilterOption = {
  label: string;
  status: SettlementStatus | undefined;
};

export const SETTLEMENT_FILTER_OPTIONS: readonly SettlementFilterOption[] = [
  { label: '전체', status: undefined },
  { label: '정산중', status: 'IN_PROGRESS' },
  { label: '정산완료', status: 'COMPLETED' },
  { label: '취소됨', status: 'CANCELED' },
];

export type SettlementStatusQuery = {
  status?: SettlementStatus;
};

export function toSettlementStatusQuery(
  status: SettlementStatus | undefined,
): SettlementStatusQuery {
  return status ? { status } : {};
}

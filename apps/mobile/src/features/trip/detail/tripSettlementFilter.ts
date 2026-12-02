import type { FilterChipOption } from '@/shared/ui/FilterChipGroup';

export type TripSettlementStatus = 'IN_PROGRESS' | 'COMPLETED' | 'CANCELED';

export const TRIP_SETTLEMENT_FILTER_OPTIONS: readonly FilterChipOption<
  TripSettlementStatus | undefined
>[] = [
  { label: '전체', value: undefined },
  { label: '정산중', value: 'IN_PROGRESS' },
  { label: '정산완료', value: 'COMPLETED' },
  { label: '취소됨', value: 'CANCELED' },
];

export type SettlementStatusQuery = {
  status?: TripSettlementStatus;
};

export function toSettlementStatusQuery(
  status: TripSettlementStatus | undefined,
): SettlementStatusQuery {
  return status ? { status } : {};
}

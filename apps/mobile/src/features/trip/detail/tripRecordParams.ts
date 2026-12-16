import type { TripRecordTab } from '@/features/trip/detail/components/TripRecordTabs';
import {
  settlementStatusSchema,
  type SettlementStatus,
} from '@/features/settlement/settlementSchema';

export type TripRecordParams = {
  recordTab?: string | string[];
  settlementStatus?: string | string[];
};

export type TripRecordInitialState = {
  tab: TripRecordTab;
  settlementStatus: SettlementStatus | undefined;
};

const DEFAULT_RECORD_STATE: TripRecordInitialState = {
  tab: 'EXPENSE',
  settlementStatus: undefined,
};

export function parseTripRecordParams({
  recordTab,
  settlementStatus,
}: TripRecordParams): TripRecordInitialState {
  if (recordTab !== 'SETTLEMENT') return DEFAULT_RECORD_STATE;
  const status = settlementStatusSchema.optional().safeParse(settlementStatus);
  if (!status.success) return DEFAULT_RECORD_STATE;
  return { tab: 'SETTLEMENT', settlementStatus: status.data };
}

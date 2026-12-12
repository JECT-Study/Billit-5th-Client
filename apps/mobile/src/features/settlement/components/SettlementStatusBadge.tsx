import type { SettlementStatus } from '@/features/settlement/settlementSchema';
import { SETTLEMENT_STATUS_LABELS } from '@/features/settlement/settlementDisplay';
import { Text } from '@/shared/ui/Text';

type SettlementStatusBadgeProps = {
  status: SettlementStatus;
};

export function SettlementStatusBadge({ status }: SettlementStatusBadgeProps) {
  return (
    <Text
      className={`text-caption-2 font-normal ${status === 'IN_PROGRESS' ? 'text-sky-60' : 'text-muted'}`}
    >
      {SETTLEMENT_STATUS_LABELS[status]}
    </Text>
  );
}

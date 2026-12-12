import type { SettlementSummary } from '@/features/settlement/settlementSchema';
import {
  formatSettlementDateLabel,
  getSettlementLocalDate,
} from '@/features/settlement/settlementDisplay';

export type SettlementDateGroup = {
  key: string;
  date: string;
  title: string;
  settlements: SettlementSummary[];
};

// 서버가 createdAt 최신순으로 주므로 받은 순서를 유지한 채 연속된 날짜끼리만 묶는다.
export function groupSettlementsByDate(
  settlements: SettlementSummary[],
): SettlementDateGroup[] {
  const groups: SettlementDateGroup[] = [];
  for (const settlement of settlements) {
    const date = getSettlementLocalDate(settlement.createdAt);
    const lastGroup = groups.at(-1);
    if (lastGroup?.date === date) {
      lastGroup.settlements.push(settlement);
      continue;
    }
    groups.push({
      key: `${date}-${settlement.settlementId}`,
      date,
      title: formatSettlementDateLabel(settlement.createdAt),
      settlements: [settlement],
    });
  }
  return groups;
}

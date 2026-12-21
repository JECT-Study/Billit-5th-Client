import type { StatementSummary } from '@/features/settlement/settlementSchema';

export type SettlementTrip = {
  tripId: string;
  name: string;
  startDate: string;
  endDate: string;
};

export function groupStatementsByTrip(
  statements: StatementSummary[],
): SettlementTrip[] {
  const tripsById = new Map<string, SettlementTrip>();
  for (const statement of statements) {
    if (tripsById.has(statement.tripId)) continue;
    tripsById.set(statement.tripId, {
      tripId: statement.tripId,
      name: statement.tripName,
      startDate: statement.tripStartDate,
      endDate: statement.tripEndDate,
    });
  }
  return [...tripsById.values()];
}

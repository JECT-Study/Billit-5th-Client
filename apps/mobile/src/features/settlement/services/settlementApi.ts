import { MY_SETTLEMENT_STATEMENTS_FIXTURE } from '@/features/settlement/services/mySettlementStatementsFixture';
import {
  settlementStatementListResponseSchema,
  type SettlementStatement,
  type SettlementStatementListResponse,
  type SettlementStatus,
} from '@/features/settlement/settlementStatementSchema';
import { isMockApiEnabled } from '@/lib/mockApi';

export type GetMySettlementStatementsParams = {
  status?: SettlementStatus;
  page?: number;
  size?: number;
};

export function toMySettlementStatementsResponse(
  statements: readonly SettlementStatement[],
  { status, page = 0, size = 20 }: GetMySettlementStatementsParams,
): SettlementStatementListResponse {
  const filtered = status
    ? statements.filter((statement) => statement.status === status)
    : statements;
  const start = page * size;

  return settlementStatementListResponseSchema.parse({
    data: filtered.slice(start, start + size),
    page: {
      page,
      size,
      totalElements: filtered.length,
      hasNext: start + size < filtered.length,
    },
  });
}

// TODO: Server #124 머지 후 실제 호출로 교체 (GET /api/v1/me/settlement-statements)
// 그 전에는 서버를 호출하지 않고, 목 설정이 켜졌을 때만 fixture를 보여준다.
export async function getMySettlementStatements(
  params: GetMySettlementStatementsParams,
): Promise<SettlementStatementListResponse> {
  return toMySettlementStatementsResponse(
    isMockApiEnabled ? MY_SETTLEMENT_STATEMENTS_FIXTURE : [],
    params,
  );
}

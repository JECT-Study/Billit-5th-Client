import { useInfiniteQuery } from '@tanstack/react-query';

import { useMySettlementStatementsQuery } from '@/features/settlement/hooks/useMySettlementStatementsQuery';
import { getMySettlementStatements } from '@/features/settlement/services/settlementApi';
import { settlementKeys } from '@/features/settlement/settlementKeys';
import { SETTLEMENT_STATUS_FILTER_OPTIONS } from '@/features/settlement/settlementStatementRow';

jest.mock('@tanstack/react-query', () => ({
  useInfiniteQuery: jest.fn(),
}));

jest.mock('@/features/settlement/services/settlementApi', () => ({
  getMySettlementStatements: jest.fn(),
}));

function getQueryOptions() {
  const options = jest.mocked(useInfiniteQuery).mock.calls[0]?.[0];
  if (!options) throw new Error('useInfiniteQuery options are missing');
  return options;
}

async function runQueryFn(pageParam: number) {
  const queryFn = getQueryOptions().queryFn as (context: {
    pageParam: number;
  }) => Promise<unknown>;
  await queryFn({ pageParam });
}

describe('useMySettlementStatementsQuery', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('칩은 전체 / 정산중 / 정산완료 / 취소됨 순서다', () => {
    expect(
      SETTLEMENT_STATUS_FILTER_OPTIONS.map((option) => option.label),
    ).toEqual(['전체', '정산중', '정산완료', '취소됨']);
  });

  it('전체 칩은 status를 보내지 않는다', async () => {
    useMySettlementStatementsQuery(undefined);
    await runQueryFn(0);

    expect(getQueryOptions().queryKey).toEqual(settlementKeys.myList());
    expect(getMySettlementStatements).toHaveBeenCalledWith({
      page: 0,
      size: 20,
    });
  });

  it.each(['IN_PROGRESS', 'COMPLETED', 'CANCELED'] as const)(
    '%s 칩은 그 status로 조회하고 칩마다 쿼리 키를 나눈다',
    async (status) => {
      useMySettlementStatementsQuery(status);
      await runQueryFn(1);

      expect(getQueryOptions().queryKey).toEqual(settlementKeys.myList(status));
      expect(getMySettlementStatements).toHaveBeenCalledWith({
        status,
        page: 1,
        size: 20,
      });
    },
  );

  it('다음 페이지 여부는 응답의 hasNext를 따른다', () => {
    useMySettlementStatementsQuery();
    const getNextPageParam = getQueryOptions().getNextPageParam as (lastPage: {
      page: { page: number; hasNext: boolean };
    }) => number | undefined;

    expect(getNextPageParam({ page: { page: 0, hasNext: true } })).toBe(1);
    expect(getNextPageParam({ page: { page: 0, hasNext: false } })).toBe(
      undefined,
    );
  });
});

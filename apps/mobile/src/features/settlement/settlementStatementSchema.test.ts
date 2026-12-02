import { settlementStatementSchema } from '@/features/settlement/settlementStatementSchema';

const statement = {
  settlementId: 'settlement-1',
  tripId: 'trip-1',
  status: 'IN_PROGRESS',
  settlementMethod: 'KRW_UNIFIED',
  expenseCount: 1,
  createdAt: '2026-11-05T03:00:00Z',
  totals: [{ currency: 'KRW', amount: '12000.00' }],
  tripMemberId: 'participant-1',
};

describe('settlementStatementSchema', () => {
  it('미정 필드(tripName·startDate·endDate)가 없어도 받는다', () => {
    expect(settlementStatementSchema.parse(statement)).toEqual(statement);
  });

  it('미정 필드가 null이거나 값이 있어도 받는다', () => {
    expect(
      settlementStatementSchema.parse({
        ...statement,
        tripName: null,
        startDate: '2026-10-18',
        endDate: null,
      }),
    ).toMatchObject({ tripName: null, startDate: '2026-10-18', endDate: null });
  });

  it.each([
    { status: 'DRAFT' },
    { settlementMethod: 'MIXED' },
    { totals: [{ currency: 'GBP', amount: '1.00' }] },
    { totals: [{ currency: 'KRW', amount: '1000' }] },
  ])('정해지지 않은 값은 거절한다: %o', (override) => {
    expect(
      settlementStatementSchema.safeParse({ ...statement, ...override })
        .success,
    ).toBe(false);
  });
});

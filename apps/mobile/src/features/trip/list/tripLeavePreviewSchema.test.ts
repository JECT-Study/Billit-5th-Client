import { tripLeavePreviewSchema } from '@/features/trip/list/tripLeavePreviewSchema';

describe('tripLeavePreviewSchema', () => {
  it('0 이상 정수인 두 건수를 받는다', () => {
    expect(
      tripLeavePreviewSchema.parse({
        unsettledExpenseCount: 0,
        inProgressSettlementCount: 2,
      }),
    ).toEqual({ unsettledExpenseCount: 0, inProgressSettlementCount: 2 });
  });

  it.each([
    { unsettledExpenseCount: -1, inProgressSettlementCount: 0 },
    { unsettledExpenseCount: 1.5, inProgressSettlementCount: 0 },
    { unsettledExpenseCount: 1 },
  ])('음수, 소수, 누락된 건수는 거절한다: %o', (value) => {
    expect(tripLeavePreviewSchema.safeParse(value).success).toBe(false);
  });
});

import {
  editLockSchema,
  expenseDetailSchema,
  expenseItemSchema,
  expenseListResponseSchema,
  expenseResponseSchema,
  expenseSummarySchema,
  lockExpirySchema,
  shareSchema,
} from './expenseSchema';
import {
  MOCK_AUTO_EXPENSE,
  MOCK_EDIT_LOCK,
  MOCK_KRW_EXPENSE,
  MOCK_MANUAL_EXPENSE,
} from '@/mocks/expenseApiMock';

it('지출 생성 응답에서 문자열 지출 ID를 확인한다', () => {
  expect(expenseResponseSchema.safeParse({ expenseId: '501' }).success).toBe(
    true,
  );
  expect(expenseResponseSchema.safeParse({ expenseId: 501 }).success).toBe(
    false,
  );
  expect(expenseResponseSchema.safeParse({}).success).toBe(false);
});

const summary = {
  expenseId: '501',
  name: '편의점 음료수',
  paidDate: '2026-11-12',
  currency: 'USD',
  amount: '28.00',
  payerTripMemberId: '201',
  settlementId: null,
  isEditLocked: false,
};

describe('expenseSummarySchema', () => {
  it('목록 항목을 확인한다', () => {
    expect(expenseSummarySchema.parse(summary)).toEqual(summary);
    expect(
      expenseSummarySchema.safeParse({ ...summary, settlementId: '9' }).success,
    ).toBe(true);
  });

  it('지원하지 않는 통화, 소수점 2자리가 아닌 금액, 잘못된 날짜를 거절한다', () => {
    expect(
      expenseSummarySchema.safeParse({ ...summary, currency: 'GBP' }).success,
    ).toBe(false);
    expect(
      expenseSummarySchema.safeParse({ ...summary, amount: '28' }).success,
    ).toBe(false);
    expect(
      expenseSummarySchema.safeParse({ ...summary, amount: 28 }).success,
    ).toBe(false);
    expect(
      expenseSummarySchema.safeParse({ ...summary, paidDate: '2026.11.12' })
        .success,
    ).toBe(false);
  });
});

it('shareSchema는 참여자별 결제 통화 금액과 원화 금액을 확인한다', () => {
  expect(
    shareSchema.safeParse({
      tripMemberId: '201',
      amount: '14.00',
      amountKrw: '21000.00',
    }).success,
  ).toBe(true);
  expect(
    shareSchema.safeParse({ tripMemberId: '201', amount: '14.00' }).success,
  ).toBe(false);
});

describe('expenseItemSchema', () => {
  const item = {
    expenseItemId: '701',
    name: '맥주',
    amount: '12.00',
    discountAmount: '2.00',
    sortOrder: 0,
    tripMemberIds: ['201', '202'],
  };

  it('품목과 이름 없는 품목을 읽는다', () => {
    expect(expenseItemSchema.parse(item)).toEqual(item);
    expect(expenseItemSchema.safeParse({ ...item, name: null }).success).toBe(
      true,
    );
  });

  it('소수점 2자리가 아닌 금액, 음수 순서, 빠진 부담자를 거절한다', () => {
    expect(expenseItemSchema.safeParse({ ...item, amount: '12' }).success).toBe(
      false,
    );
    expect(
      expenseItemSchema.safeParse({ ...item, sortOrder: -1 }).success,
    ).toBe(false);
    const { tripMemberIds: _, ...withoutMembers } = item;
    expect(expenseItemSchema.safeParse(withoutMembers).success).toBe(false);
  });
});

describe('expenseDetailSchema', () => {
  it('자동 환율, 직접 입력 환율, 원화 지출 목을 모두 읽는다', () => {
    for (const detail of [
      MOCK_AUTO_EXPENSE,
      MOCK_MANUAL_EXPENSE,
      MOCK_KRW_EXPENSE,
    ]) {
      expect(expenseDetailSchema.parse(detail)).toEqual(detail);
    }
  });

  it('환율 출처는 null일 수 있지만 빠지면 거절한다', () => {
    expect(MOCK_MANUAL_EXPENSE.exchangeRateProvider).toBeNull();
    const { exchangeRateProvider: _, ...withoutProvider } = MOCK_AUTO_EXPENSE;
    expect(expenseDetailSchema.safeParse(withoutProvider).success).toBe(false);
  });

  it('알 수 없는 분배 방식, 결제 수단, 환율 출처를 거절한다', () => {
    expect(
      expenseDetailSchema.safeParse({ ...MOCK_AUTO_EXPENSE, splitType: 'X' })
        .success,
    ).toBe(false);
    expect(
      expenseDetailSchema.safeParse({
        ...MOCK_AUTO_EXPENSE,
        paymentMethod: 'POINT',
      }).success,
    ).toBe(false);
    expect(
      expenseDetailSchema.safeParse({
        ...MOCK_AUTO_EXPENSE,
        exchangeRateSource: 'BANK',
      }).success,
    ).toBe(false);
  });
});

it('expenseListResponseSchema는 목록과 최상위 page를 함께 확인한다', () => {
  const response = {
    data: [summary],
    page: { page: 0, size: 20, totalElements: 1, hasNext: false },
  };
  expect(expenseListResponseSchema.parse(response)).toEqual(response);
  expect(expenseListResponseSchema.safeParse({ data: [summary] }).success).toBe(
    false,
  );
});

describe('잠금 스키마', () => {
  it('editLockSchema는 UUID 토큰과 ISO 만료 시각을 확인한다', () => {
    expect(editLockSchema.parse(MOCK_EDIT_LOCK)).toEqual(MOCK_EDIT_LOCK);
    expect(
      editLockSchema.safeParse({ ...MOCK_EDIT_LOCK, lockToken: 'token' })
        .success,
    ).toBe(false);
    expect(
      editLockSchema.safeParse({ ...MOCK_EDIT_LOCK, expiresAt: '2026-11-30' })
        .success,
    ).toBe(false);
  });

  it('lockExpirySchema는 연장된 만료 시각을 확인한다', () => {
    expect(
      lockExpirySchema.safeParse({ expiresAt: '2026-11-30T03:07:00.123Z' })
        .success,
    ).toBe(true);
    expect(lockExpirySchema.safeParse({}).success).toBe(false);
  });
});

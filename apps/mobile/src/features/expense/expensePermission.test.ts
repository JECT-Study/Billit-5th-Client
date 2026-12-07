import { canDeleteExpense, canEditExpense } from './expensePermission';
import type { Participant } from '@/features/trip/tripDetailSchema';

function participant(
  tripMemberId: string,
  memberId: string | null,
  overrides: Partial<Participant> = {},
): Participant {
  return {
    tripMemberId,
    memberId,
    tripNickname: tripMemberId,
    role: 'MEMBER',
    participantStatus: 'MEMBER',
    shareAmountKrw: '0.00',
    ...overrides,
  };
}

const participants = [
  participant('201', '1', { role: 'ADMIN' }),
  participant('202', '2'),
  participant('203', '3'),
];
const expense = { createdByTripMemberId: '202', splitType: 'EQUAL' } as const;

it('지출 기록자는 수정할 수 있다', () => {
  expect(canEditExpense(expense, { myRole: 'MEMBER', participants }, '2')).toBe(
    true,
  );
});

it('여행 관리자는 기록자가 아니어도 수정할 수 있다', () => {
  expect(canEditExpense(expense, { myRole: 'ADMIN', participants }, '1')).toBe(
    true,
  );
});

it('기록자도 관리자도 아니면 수정할 수 없다', () => {
  expect(canEditExpense(expense, { myRole: 'MEMBER', participants }, '3')).toBe(
    false,
  );
});

it('내 회원 ID를 모르면 기록자 여부를 판단하지 않는다', () => {
  expect(
    canEditExpense(expense, { myRole: 'MEMBER', participants }, null),
  ).toBe(false);
});

it('나간 참여자 행과 회원 ID가 같아도 현재 참여자가 아니면 기록자로 보지 않는다', () => {
  expect(
    canEditExpense(
      expense,
      {
        myRole: 'MEMBER',
        participants: [participant('202', '2', { participantStatus: 'LEFT' })],
      },
      '2',
    ),
  ).toBe(false);
});

it('품목별 지출도 기록자나 관리자는 수정할 수 있다', () => {
  const byItem = { ...expense, splitType: 'BY_ITEM' } as const;
  expect(canEditExpense(byItem, { myRole: 'ADMIN', participants }, '1')).toBe(
    true,
  );
  expect(canEditExpense(byItem, { myRole: 'MEMBER', participants }, '2')).toBe(
    true,
  );
  expect(canEditExpense(byItem, { myRole: 'MEMBER', participants }, '3')).toBe(
    false,
  );
});

describe('canDeleteExpense', () => {
  const byItem = { ...expense, splitType: 'BY_ITEM' } as const;

  it('기록자와 관리자는 품목별 지출도 삭제할 수 있다', () => {
    expect(
      canDeleteExpense(byItem, { myRole: 'MEMBER', participants }, '2'),
    ).toBe(true);
    expect(
      canDeleteExpense(byItem, { myRole: 'ADMIN', participants }, '1'),
    ).toBe(true);
  });

  it('기록자도 관리자도 아니면 삭제할 수 없다', () => {
    expect(
      canDeleteExpense(expense, { myRole: 'MEMBER', participants }, '3'),
    ).toBe(false);
    expect(
      canDeleteExpense(expense, { myRole: 'MEMBER', participants }, null),
    ).toBe(false);
  });
});

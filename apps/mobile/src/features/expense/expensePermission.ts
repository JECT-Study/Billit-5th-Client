import type { ExpenseDetail } from '@/features/expense/expenseSchema';
import type { TripDetail } from '@/features/trip/tripDetailSchema';

type ExpenseTrip = Pick<TripDetail, 'myRole' | 'participants'>;

/**
 * 지출 삭제는 기록자나 여행 관리자만 할 수 있다. 결제자라는 이유만으로는 할 수 없다.
 * currentMemberId는 회원 ID(memberId)라 참여자 목록에서 여행 참여자 ID로 바꿔 비교한다.
 */
export function canDeleteExpense(
  expense: Pick<ExpenseDetail, 'createdByTripMemberId'>,
  trip: ExpenseTrip,
  currentMemberId: string | null,
) {
  if (trip.myRole === 'ADMIN') return true;
  if (!currentMemberId) return false;
  const me = trip.participants.find(
    (participant) =>
      participant.participantStatus === 'MEMBER' &&
      participant.memberId === currentMemberId,
  );
  return me?.tripMemberId === expense.createdByTripMemberId;
}

export function canEditExpense(
  expense: Pick<ExpenseDetail, 'createdByTripMemberId' | 'splitType'>,
  trip: ExpenseTrip,
  currentMemberId: string | null,
) {
  // TODO(EXP-BY-ITEM): 품목별 수정 폼이 생기면 품목별 지출도 수정할 수 있게 한다.
  if (expense.splitType !== 'EQUAL') return false;
  return canDeleteExpense(expense, trip, currentMemberId);
}

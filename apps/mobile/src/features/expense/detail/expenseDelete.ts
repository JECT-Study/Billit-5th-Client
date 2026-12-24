import { parseApiError } from '@/lib/apiError';

// 임시 문구(디자이너 확인 전): 수정 불가 토스트 문구를 삭제에 맞게 바꿨다.
export const EXPENSE_DELETE_EDIT_LOCKED_MESSAGE =
  '다른 참여자가 편집 중이라 삭제할 수 없어요.';
export const EXPENSE_DELETE_SETTLEMENT_LOCKED_MESSAGE =
  '정산이 진행 중이라 내역을 삭제할 수 없어요.';
const EXPENSE_DELETE_FAILED_MESSAGE =
  '지출 내역을 삭제하지 못했어요. 다시 시도해주세요.';

export type ExpenseDeleteFailure = { isDeleted: false; message: string };
export type ExpenseDeleteOutcome = { isDeleted: true } | ExpenseDeleteFailure;

/**
 * 삭제 요청 실패를 결과로 바꾼다.
 * 404는 이미 삭제됐거나, 앞선 삭제 응답을 받지 못해 다시 보낸 경우라 삭제된 것으로 본다.
 */
export function getExpenseDeleteOutcome(error: unknown): ExpenseDeleteOutcome {
  const apiError = parseApiError(error);
  if (apiError?.status === 404) return { isDeleted: true };
  if (apiError?.status === 409) {
    if (apiError.code === 'EXPENSE_EDIT_LOCKED')
      return { isDeleted: false, message: EXPENSE_DELETE_EDIT_LOCKED_MESSAGE };
    if (apiError.code === 'EXPENSE_SETTLEMENT_LOCKED')
      return {
        isDeleted: false,
        message: EXPENSE_DELETE_SETTLEMENT_LOCKED_MESSAGE,
      };
  }
  return {
    isDeleted: false,
    message: apiError?.message ?? EXPENSE_DELETE_FAILED_MESSAGE,
  };
}

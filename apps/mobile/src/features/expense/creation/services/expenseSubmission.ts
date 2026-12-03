import {
  createExpense,
  type ExpenseRequest,
} from '@/features/expense/services/expenseApi';
import { parseApiError } from '@/lib/apiError';

export function createExpenseSubmission(
  tripId: string,
  request: ExpenseRequest,
  key: string,
  onExpenseSaved: () => void,
) {
  let isExpenseSaved = false;

  async function submit() {
    if (isExpenseSaved) return;
    try {
      await createExpense(tripId, request, key);
    } catch (cause) {
      const status = parseApiError(cause)?.status;
      if (status && status >= 400 && status < 500) throw cause;
      // 응답이 불확실하면 본문과 멱등성 키를 그대로 유지해 한 번 재시도한다.
      await createExpense(tripId, request, key);
    }
    isExpenseSaved = true;
    onExpenseSaved();
  }
  return { submit };
}

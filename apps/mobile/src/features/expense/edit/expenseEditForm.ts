import type {
  ExpenseDetail,
  ExpenseItem,
} from '@/features/expense/expenseSchema';
import type { ExpenseItemInput } from '@/features/expense/shared/expenseItemValidation';
import type { ExchangeRateOrigin } from '@/features/expense/edit/services/expenseUpdateRequest';
import { PAYMENT_METHOD_LABELS } from '@/features/expense/shared/paymentMethod';

export type ExpenseEditFormValues = {
  splitType: ExpenseDetail['splitType'];
  name: string;
  amount: string;
  discount: string;
  currency: ExpenseDetail['currency'];
  paidDate: string;
  payment: string;
  payerId: string;
  participantIds: string[];
  items: ExpenseItemInput[];
  exchangeRate: string;
  exchangeRateSource: ExpenseDetail['exchangeRateSource'];
  exchangeRateOrigin: ExchangeRateOrigin | null;
};

function toMoneyInputValue(amount: string) {
  return amount.endsWith('.00') ? amount.slice(0, -3) : amount;
}

// 할인은 선택 입력이라 0이면 등록 화면처럼 빈칸으로 둔다.
function toOptionalMoneyInputValue(amount: string) {
  return amount === '0.00' ? '' : toMoneyInputValue(amount);
}

/**
 * 서버는 '기타' 품목인지 저장하지 않으므로 불러온 품목은 모두 일반 품목이다.
 * 등록 때 '기타' 품목에 더해 보낸 전체 할인도 품목 금액에 남아 있어, 그대로 넣어도 합계가 맞는다.
 */
export function toExpenseItemInput(item: ExpenseItem): ExpenseItemInput {
  return {
    id: item.expenseItemId,
    name: item.name ?? '',
    amount: toMoneyInputValue(item.amount),
    discount: toOptionalMoneyInputValue(item.discountAmount),
    participantIds: item.tripMemberIds,
  };
}

export function toExpenseEditFormValues(
  detail: ExpenseDetail,
): ExpenseEditFormValues {
  return {
    splitType: detail.splitType,
    name: detail.name,
    amount: toMoneyInputValue(detail.amount),
    // 1/N 지출은 예전에 저장한 할인이 있어도 다시 보낼 수 없어 비운다.
    discount:
      detail.splitType === 'EQUAL'
        ? ''
        : toOptionalMoneyInputValue(detail.discountAmount),
    currency: detail.currency,
    paidDate: detail.paidDate,
    payment: PAYMENT_METHOD_LABELS[detail.paymentMethod],
    payerId: detail.payerTripMemberId,
    // 0원 품목에만 든 참여자가 shares에 없어도 나간 참여자 목록에 남게 품목 부담자를 합친다.
    participantIds: [
      ...new Set([
        ...detail.shares.map((share) => share.tripMemberId),
        ...detail.items.flatMap((item) => item.tripMemberIds),
      ]),
    ],
    items: detail.items.map(toExpenseItemInput),
    exchangeRate: detail.exchangeRate,
    exchangeRateSource: detail.exchangeRateSource,
    exchangeRateOrigin:
      detail.exchangeRateProvider && detail.exchangeRateBaseDate
        ? {
            provider: detail.exchangeRateProvider,
            baseDate: detail.exchangeRateBaseDate,
          }
        : null,
  };
}

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import { decimalString } from '@/features/expense/shared/expenseCalculation';
import {
  validateExpenseItems,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import type { validateExpense } from '@/features/expense/shared/expenseValidation';
import type { Currency } from '@/shared/currency';

type ExpenseFormErrorsInput = {
  currency: Currency | undefined;
  amount: string;
  discount: string;
  exchangeRate: string;
  validation: Pick<
    ReturnType<typeof validateExpense>,
    | 'paidAmount'
    | 'discountAmount'
    | 'rate'
    | 'isOriginalAmountExceeded'
    | 'isKrwAmountExceeded'
  >;
  splitType: 'EQUAL' | 'BY_ITEM';
  items: ExpenseItemInput[];
  itemResult: ReturnType<typeof validateExpenseItems> | null;
};

function getItemDifference(
  itemResult: ExpenseFormErrorsInput['itemResult'],
  currency: Currency | undefined,
) {
  if (!itemResult?.amountStatus || !currency) return '';
  // 부족은 화면 차액을, 초과는 전체 할인까지 반영한 서버 기준 차액을 안내한다
  const difference =
    itemResult.amountStatus === 'excess'
      ? -itemResult.amountRemainder
      : itemResult.displayRemainder > 0n
        ? itemResult.displayRemainder
        : 0n;
  return formatExpenseAmount(decimalString(difference), currency);
}

export function getExpenseFormErrors({
  currency,
  amount,
  discount,
  exchangeRate,
  validation,
  splitType,
  items,
  itemResult,
}: ExpenseFormErrorsInput) {
  const {
    paidAmount,
    discountAmount,
    rate,
    isOriginalAmountExceeded,
    isKrwAmountExceeded,
  } = validation;
  const amountFormatMessage =
    currency === 'KRW' || currency === 'JPY'
      ? '0 이상의 숫자로 입력해주세요. (정수 최대 10자리)'
      : '0 이상의 숫자로 입력해주세요. (정수 최대 10자리, 소수점 최대 2자리)';
  const isByItem = splitType === 'BY_ITEM';
  const hasBlankItem = items.some(
    (item) => !item.amount.trim() && !item.discount.trim(),
  );
  const displayItems = hasBlankItem
    ? items.filter((item) => item.amount.trim() || item.discount.trim())
    : items;
  const displayResult =
    isByItem &&
    itemResult?.amountStatus === null &&
    hasBlankItem &&
    displayItems.length > 0 &&
    currency &&
    paidAmount !== null &&
    discountAmount !== null
      ? validateExpenseItems(displayItems, currency, paidAmount, discountAmount)
      : itemResult;
  const difference = getItemDifference(displayResult, currency);
  const hasItemAmount = items.some((item) => item.amount !== '');
  const amountMismatchError =
    !isByItem || !hasItemAmount || !displayResult
      ? undefined
      : displayResult.amountStatus === 'excess'
        ? `품목별 금액의 총합이 총 금액보다 ${difference} 넘어요.`
        : displayResult.amountStatus === 'inconsistent'
          ? '품목 금액과 전체 할인을 확인해주세요. 총 결제금액과 일치하지 않아요.'
          : displayResult.amountStatus === 'distributable'
            ? `품목별 금액의 총합이 총 금액보다 ${difference} 적어요.`
            : undefined;
  return {
    amountError:
      amount && paidAmount === null ? amountFormatMessage : undefined,
    discountError:
      discount && discountAmount === null
        ? amountFormatMessage
        : isOriginalAmountExceeded
          ? '총 금액과 할인 금액의 합계는 정수 최대 10자리로 입력해주세요.'
          : isByItem && itemResult?.isOriginalAmountExceeded
            ? '총 금액과 전체 할인, 품목 할인 합계는 정수 최대 10자리로 입력해주세요.'
            : undefined,
    rateError:
      exchangeRate && (rate === null || rate <= 0n)
        ? '0보다 큰 숫자로 입력해주세요. (정수 최대 10자리, 소수점 최대 2자리)'
        : isKrwAmountExceeded
          ? '원화 환산 금액은 정수 최대 10자리로 입력해주세요.'
          : undefined,
    amountMismatchError,
    difference,
  };
}

import { formatExpenseAmount } from '@/features/expense/creation/expenseDisplay';
import type {
  CurrencyAmount,
  SettlementStatus,
} from '@/features/settlement/settlementSchema';
import { formatSettlementKrw } from '@/features/settlement/settlementPreviewDisplay';

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

export const SETTLEMENT_STATUS_LABELS: Record<SettlementStatus, string> = {
  IN_PROGRESS: '정산중',
  COMPLETED: '정산완료',
  CANCELED: '취소됨',
};

export function formatCurrencyAmounts(amounts: CurrencyAmount[]) {
  if (amounts.length === 0) return [formatSettlementKrw('0')];
  return amounts.map(({ currency, amount }) =>
    currency === 'KRW'
      ? formatSettlementKrw(amount)
      : formatExpenseAmount(amount, currency),
  );
}

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function getSettlementLocalDate(createdAt: string) {
  const date = new Date(createdAt);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatSettlementDateLabel(createdAt: string) {
  const date = new Date(createdAt);
  return `${date.getFullYear()}.${pad(date.getMonth() + 1)}.${pad(date.getDate())} (${WEEKDAY_LABELS[date.getDay()] ?? ''})`;
}

export function formatSettlementTitle(createdAt: string) {
  const date = new Date(createdAt);
  return `${pad(date.getMonth() + 1)}/${pad(date.getDate())} 정산서`;
}

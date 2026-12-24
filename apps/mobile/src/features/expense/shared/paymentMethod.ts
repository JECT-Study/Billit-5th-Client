import type { PaymentMethod } from '@/features/expense/services/expenseApi';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CASH: '현금',
  CARD: '카드',
  TRAVEL_CARD: '트래블카드',
};

export const PAYMENT_METHOD_OPTIONS = [
  PAYMENT_METHOD_LABELS.CASH,
  PAYMENT_METHOD_LABELS.CARD,
  PAYMENT_METHOD_LABELS.TRAVEL_CARD,
];

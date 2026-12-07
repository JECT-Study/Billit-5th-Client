import {
  calculateRequestShares,
  formatRequestShareCaption,
} from './expenseRequestShares';
import type { ExpenseRequest } from '@/features/expense/services/expenseApi';

const base = {
  name: '저녁',
  currency: 'KRW' as const,
  paidDate: '2026-11-12',
  paymentMethod: 'CARD' as const,
  payerTripMemberId: '201',
  amount: '30000.00',
  discountAmount: '0.00',
  exchangeRate: '1.00',
  exchangeRateSource: 'MANUAL' as const,
};
const equal: ExpenseRequest = {
  ...base,
  splitType: 'EQUAL',
  tripMemberIds: ['201', '202', '203'],
};
const byItem: ExpenseRequest = {
  ...base,
  splitType: 'BY_ITEM',
  items: [
    {
      name: '맥주',
      amount: '20000.00',
      discountAmount: '0.00',
      tripMemberIds: ['201', '202'],
    },
    {
      name: '콜라',
      amount: '10000.00',
      discountAmount: '0.00',
      tripMemberIds: ['202'],
    },
  ],
};

it('전체 1/N이면 정산 대상끼리 똑같이 나눈다', () => {
  expect(calculateRequestShares(equal).map((share) => share.amount)).toEqual([
    '10000.00',
    '10000.00',
    '10000.00',
  ]);
});

it('품목별이면 품목마다 부담자끼리 나눈 금액을 더한다', () => {
  expect(calculateRequestShares(byItem)).toEqual([
    { id: '201', amount: '10000.00', amountKrw: '10000' },
    { id: '202', amount: '20000.00', amountKrw: '20000' },
  ]);
});

it('품목별이면 참여자가 부담하는 품목명을 보조 문구로 쓴다', () => {
  expect(formatRequestShareCaption(byItem, '201')).toBe('맥주');
  expect(formatRequestShareCaption(byItem, '202')).toBe('맥주, 콜라');
  expect(formatRequestShareCaption(equal, '201')).toBeNull();
});

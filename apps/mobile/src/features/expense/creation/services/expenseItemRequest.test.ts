import { makeExpenseItemRequests } from './expenseItemRequest';
import {
  validateExpenseItems,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import { calculateItemShares } from '@/features/expense/shared/expenseCalculation';

const items: ExpenseItemInput[] = [
  {
    id: '1',
    name: '스테이크',
    amount: '70',
    discount: '10',
    participantIds: ['1', '2', '3'],
  },
  {
    id: '2',
    name: '콜라',
    amount: '30',
    discount: '',
    participantIds: ['1', '2'],
  },
];

it('선택한 남은 금액에 전체 할인을 더해 대상자 합집합의 일반 품목으로 보낸다', () => {
  const validation = validateExpenseItems(items, 'USD', 10000n, 500n, true);
  const requestItems = makeExpenseItemRequests(validation);
  expect(requestItems[2]).toEqual({
    name: '남은 금액',
    amount: '15.00',
    discountAmount: '0.00',
    tripMemberIds: ['1', '2', '3'],
  });
  expect(calculateItemShares(10000n, 133490n, 'USD', requestItems)).toEqual([
    { id: '1', amount: '38.10', amountKrw: '50860' },
    { id: '2', amount: '38.09', amountKrw: '50846' },
    { id: '3', amount: '23.81', amountKrw: '31784' },
  ]);
});

it('합계가 맞는 경우 품목만 전송하고, 불일치한 입력은 요청을 만들지 않는다', () => {
  const item = { ...items[0], amount: '100000', discount: '' };
  const matched = validateExpenseItems(
    [item],
    'KRW',
    9000000n,
    1000000n,
    false,
  );
  expect(makeExpenseItemRequests(matched)).toEqual([
    {
      name: '스테이크',
      amount: '100000.00',
      discountAmount: '0.00',
      tripMemberIds: ['1', '2', '3'],
    },
  ]);
  const inconsistent = validateExpenseItems(
    [item],
    'KRW',
    10000000n,
    1000000n,
    true,
  );
  expect(() => makeExpenseItemRequests(inconsistent)).toThrow();
});

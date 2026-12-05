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

it('기타 품목의 화면 금액에 전체 할인을 더해 서버 요청으로 보낸다', () => {
  const validation = validateExpenseItems(
    [
      ...items,
      {
        id: '3',
        name: '기타',
        amount: '10',
        discount: '',
        participantIds: ['1', '2', '3'],
        isRemainderItem: true,
      },
    ],
    'USD',
    10000n,
    500n,
  );
  const requestItems = makeExpenseItemRequests(validation);
  expect(requestItems[2]).toEqual({
    name: '기타',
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

it('기타 품목을 수정해 여러 번 추가해도 전체 할인은 한 번만 반영한다', () => {
  const validation = validateExpenseItems(
    [
      ...items,
      {
        id: '3',
        name: '팁',
        amount: '6',
        discount: '',
        participantIds: ['1', '2', '3'],
        isRemainderItem: true,
      },
      {
        id: '4',
        name: '기타',
        amount: '4',
        discount: '',
        participantIds: ['1', '2', '3'],
        isRemainderItem: true,
      },
    ],
    'USD',
    10000n,
    500n,
  );
  expect(makeExpenseItemRequests(validation).slice(2)).toMatchObject([
    { name: '팁', amount: '11.00' },
    { name: '기타', amount: '4.00' },
  ]);
});

it('합계가 맞는 경우 품목만 전송하고, 불일치한 입력은 요청을 만들지 않는다', () => {
  const item = { ...items[0], amount: '100000', discount: '' };
  const matched = validateExpenseItems([item], 'KRW', 9000000n, 1000000n);
  expect(makeExpenseItemRequests(matched)).toEqual([
    {
      name: '스테이크',
      amount: '100000.00',
      discountAmount: '0.00',
      tripMemberIds: ['1', '2', '3'],
    },
  ]);
  const inconsistent = validateExpenseItems([item], 'KRW', 10000000n, 1000000n);
  expect(() => makeExpenseItemRequests(inconsistent)).toThrow();
});

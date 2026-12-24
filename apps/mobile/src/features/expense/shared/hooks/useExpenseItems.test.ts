import { makeRemainderItem } from './useExpenseItems';

it('남은 금액을 기타 품목으로 만들고 기존 정산 대상자의 합집합을 선택한다', () => {
  const item = makeRemainderItem(
    [
      {
        id: 'a',
        name: '식사',
        amount: '70',
        discount: '',
        participantIds: ['2', '1'],
      },
      {
        id: 'b',
        name: '음료',
        amount: '30',
        discount: '',
        participantIds: ['1', '3'],
      },
    ],
    1500n,
    'remainder',
  );

  expect(item).toEqual({
    id: 'remainder',
    name: '기타',
    amount: '15',
    discount: '',
    participantIds: ['2', '1', '3'],
    isRemainderItem: true,
  });
});

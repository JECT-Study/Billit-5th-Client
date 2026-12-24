import { expenseKeys } from './expenseKeys';
import { tripKeys } from '@/features/trip/tripKeys';

it('지출 키는 여행 키 아래에 있어 tripKeys.all 무효화에 함께 포함된다', () => {
  const list = expenseKeys.list('1', {});
  const detail = expenseKeys.detail('1', '501');
  expect(list.slice(0, tripKeys.all.length)).toEqual([...tripKeys.all]);
  expect(detail.slice(0, tripKeys.all.length)).toEqual([...tripKeys.all]);
});

it('목록 키는 날짜 조건마다 다르고 lists(tripId)로 한 번에 무효화할 수 있다', () => {
  const all = expenseKeys.list('1', {});
  const day = expenseKeys.list('1', {
    fromDate: '2026-10-18',
    toDate: '2026-10-18',
  });
  expect(all).not.toEqual(day);
  expect(all.slice(0, expenseKeys.lists('1').length)).toEqual([
    ...expenseKeys.lists('1'),
  ]);
  expect(day.slice(0, expenseKeys.lists('1').length)).toEqual([
    ...expenseKeys.lists('1'),
  ]);
  expect(expenseKeys.detail('1', '501')).not.toContain('list');
});

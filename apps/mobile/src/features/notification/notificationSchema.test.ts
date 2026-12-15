import { notificationListResponseSchema } from './notificationSchema';

const notification = {
  notificationId: '501',
  type: 'SETTLEMENT_REQUESTED',
  message: '[오사카 여행] 정산이 확정됐어요. 내 정산서를 확인해 주세요.',
  tripId: '10',
  settlementId: '77',
  expenseId: null,
  isTripAvailable: true,
  isRead: false,
  createdAt: '2026-12-10T09:00:00Z',
};
const page = { page: 0, size: 20, totalElements: 2, hasNext: false };

it('모르는 종류의 알림만 빼고 나머지는 받는다', () => {
  const result = notificationListResponseSchema.parse({
    data: [{ notificationId: '502', type: 'TRIP_INVITED' }, notification],
    page,
  });
  expect(result.data).toEqual([notification]);
});

it('아는 종류의 알림에 필수값이 없으면 실패한다', () => {
  const { message: _, ...invalid } = notification;
  expect(
    notificationListResponseSchema.safeParse({ data: [invalid], page }).success,
  ).toBe(false);
});

import { formatNotificationTime } from './notificationDisplay';

function format(createdAt: string, now: string) {
  return formatNotificationTime(
    new Date(`${createdAt}+09:00`).toISOString(),
    Date.parse(`${now}+09:00`),
  );
}

it('오늘 받은 알림은 하루가 끝날 때까지 기기 시간대의 시각으로 표시한다', () => {
  expect(format('2026-12-10T00:05:00', '2026-12-10T23:59:59')).toBe('00:05');
  expect(format('2026-12-10T14:30:00', '2026-12-10T14:30:00')).toBe('14:30');
});

it('24시간이 지나지 않았어도 날짜가 바뀌면 1일 전으로 표시한다', () => {
  expect(format('2026-12-10T23:59:00', '2026-12-11T00:00:00')).toBe('1일 전');
});

it('24시간이 지났어도 어제 받은 알림이면 1일 전으로 표시한다', () => {
  expect(format('2026-12-10T00:00:00', '2026-12-11T23:59:59')).toBe('1일 전');
});

it('그 이전은 날짜 차이만큼 N일 전으로 표시한다', () => {
  expect(format('2026-12-10T23:59:00', '2026-12-12T00:00:00')).toBe('2일 전');
  expect(format('2026-11-30T12:00:00', '2026-12-29T12:00:00')).toBe('29일 전');
});

it('기기 시계가 느려 미래 시각이면 시각으로 표시한다', () => {
  expect(format('2026-12-11T00:10:00', '2026-12-10T23:50:00')).toBe('00:10');
});

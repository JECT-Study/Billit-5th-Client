import { formatNotificationTime } from './notificationDisplay';

// 한국 시간 14:30
const createdAt = '2026-12-10T05:30:00Z';
const HOUR_MS = 60 * 60 * 1000;

function formatAfter(elapsedMs: number) {
  return formatNotificationTime(createdAt, Date.parse(createdAt) + elapsedMs);
}

it('24시간 직전까지는 기기 시간대의 시각으로 표시한다', () => {
  expect(formatAfter(24 * HOUR_MS - 1)).toBe('14:30');
});

it('정확히 24시간이 지나면 1일 전으로 표시한다', () => {
  expect(formatAfter(24 * HOUR_MS)).toBe('1일 전');
});

it('48시간이 되기 전까지는 1일 전, 48시간부터 2일 전으로 표시한다', () => {
  expect(formatAfter(48 * HOUR_MS - 1)).toBe('1일 전');
  expect(formatAfter(48 * HOUR_MS)).toBe('2일 전');
});

it('기기 시계가 느려 미래 시각이면 시각으로 표시한다', () => {
  expect(formatAfter(-5 * HOUR_MS)).toBe('14:30');
});

it('한 자리 시와 분은 0을 채운다', () => {
  const midnight = '2026-12-09T15:05:00Z';
  expect(formatNotificationTime(midnight, Date.parse(midnight))).toBe('00:05');
});

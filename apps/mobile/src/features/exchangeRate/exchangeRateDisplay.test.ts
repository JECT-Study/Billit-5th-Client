import {
  formatRateAmount,
  formatRegisteredDate,
} from '@/features/exchangeRate/exchangeRateDisplay';

it('등록 시각을 기기 시간대의 날짜 라벨로 바꾼다', () => {
  const createdAt = '2026-11-05T03:00:00Z';
  const local = new Date(createdAt);
  const expected = [
    local.getFullYear(),
    String(local.getMonth() + 1).padStart(2, '0'),
    String(local.getDate()).padStart(2, '0'),
  ].join('.');
  expect(formatRegisteredDate(createdAt)).toBe(`${expected} 등록`);
});

it('환율에 천 단위 구분자를 넣고 소수가 0이면 생략한다', () => {
  expect(formatRateAmount('1450.00')).toBe('1,450');
  expect(formatRateAmount('9.12')).toBe('9.12');
  expect(formatRateAmount('1234567.50')).toBe('1,234,567.50');
});

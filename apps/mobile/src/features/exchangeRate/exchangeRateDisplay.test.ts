import {
  formatExchangeDate,
  formatRateAmount,
} from '@/features/exchangeRate/exchangeRateDisplay';

it('환전 날짜를 시간대 변환 없이 환전 라벨로 바꾼다', () => {
  expect(formatExchangeDate('2026-11-06')).toBe('2026.11.06 환전');
});

it('환율에 천 단위 구분자를 넣고 소수가 0이면 생략한다', () => {
  expect(formatRateAmount('1450.00')).toBe('1,450');
  expect(formatRateAmount('9.12')).toBe('9.12');
  expect(formatRateAmount('1234567.50')).toBe('1,234,567.50');
});

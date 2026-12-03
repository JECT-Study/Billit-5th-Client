import { calculateExchangeRate } from '@/features/exchangeRate/exchangeRateCalculation';

it('원화를 외화로 나눠 소수점 둘째 자리 문자열로 만든다', () => {
  expect(calculateExchangeRate('91200', '10000')).toBe('9.12');
  expect(calculateExchangeRate('1450', '1')).toBe('1450.00');
  expect(calculateExchangeRate('1000', '0.75')).toBe('1333.33');
});

it('셋째 자리에서 반올림한다', () => {
  expect(calculateExchangeRate('10', '3')).toBe('3.33');
  expect(calculateExchangeRate('20', '3')).toBe('6.67');
  expect(calculateExchangeRate('1', '200')).toBe('0.01');
});

it('외화가 0이거나 형식이 맞지 않으면 계산하지 않는다', () => {
  expect(calculateExchangeRate('1000', '0')).toBeNull();
  expect(calculateExchangeRate('1000', '0.00')).toBeNull();
  expect(calculateExchangeRate('', '100')).toBeNull();
  expect(calculateExchangeRate('1000', '1.234')).toBeNull();
  expect(calculateExchangeRate('-1000', '10')).toBeNull();
});

it('반올림 결과가 0.00이면 계산하지 않는다', () => {
  expect(calculateExchangeRate('1', '201')).toBeNull();
  expect(calculateExchangeRate('0', '100')).toBeNull();
});

it('정수부가 10자리를 넘으면 계산하지 않는다', () => {
  expect(calculateExchangeRate('9999999999', '1')).toBe('9999999999.00');
  expect(calculateExchangeRate('10000000000', '1')).toBeNull();
  expect(calculateExchangeRate('9999999999.995', '1')).toBeNull();
});

import {
  formatMoneyInput,
  isDecimalPointPending,
  unformatMoneyInput,
} from './moneyInput';

it('정수부에만 쉼표를 넣고 입력 중인 소수점을 보존한다', () => {
  expect(formatMoneyInput('')).toBe('');
  expect(formatMoneyInput('1000')).toBe('1,000');
  expect(formatMoneyInput('1234567.00')).toBe('1,234,567.00');
  expect(formatMoneyInput('1234.')).toBe('1,234.');
  expect(formatMoneyInput('0.01')).toBe('0.01');
  expect(unformatMoneyInput('1,234,567.00')).toBe('1234567.00');
});

it('소수점까지만 입력한 값은 입력 중으로 본다', () => {
  expect(isDecimalPointPending('12.')).toBe(true);
  expect(isDecimalPointPending('12.5')).toBe(false);
  expect(isDecimalPointPending('12')).toBe(false);
  expect(isDecimalPointPending('')).toBe(false);
});

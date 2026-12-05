import { hasChangedReferenceExchangeRate } from './manualExchangeRate';

it('기준 환율과 실제로 다른 수동 입력만 변경으로 판단한다', () => {
  expect(hasChangedReferenceExchangeRate(null, '9.00')).toBe(false);
  expect(hasChangedReferenceExchangeRate('9', '9.00')).toBe(false);
  expect(hasChangedReferenceExchangeRate('9.01', '9.00')).toBe(true);
  expect(hasChangedReferenceExchangeRate('9', undefined)).toBe(true);
});

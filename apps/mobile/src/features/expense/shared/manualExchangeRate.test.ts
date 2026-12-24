import {
  getEffectiveManualRate,
  hasChangedReferenceExchangeRate,
} from './manualExchangeRate';
import { getDefaultExchangeRateContextKey } from '@/features/exchangeRate/hooks/useDefaultExchangeRateQuery';

it('기준 환율과 실제로 다른 수동 입력만 변경으로 판단한다', () => {
  expect(hasChangedReferenceExchangeRate(null, '9.00')).toBe(false);
  expect(hasChangedReferenceExchangeRate('9', '9.00')).toBe(false);
  expect(hasChangedReferenceExchangeRate('9.01', '9.00')).toBe(true);
  expect(hasChangedReferenceExchangeRate('9', undefined)).toBe(true);
});

describe('getEffectiveManualRate', () => {
  const base = {
    currency: 'JPY' as const,
    isPayerMe: true,
    exchangeMethod: 'CASH' as const,
  };
  const manualRate = {
    context: getDefaultExchangeRateContextKey(base),
    value: '9.30',
  };

  it('결제일만 바뀌면 직접 입력하거나 가져온 환율을 유지한다', () => {
    const contextAfterDateChange = getDefaultExchangeRateContextKey(base);
    expect(getEffectiveManualRate(manualRate, contextAfterDateChange)).toBe(
      '9.30',
    );
  });

  it.each([
    { label: '통화', overrides: { currency: 'USD' as const } },
    { label: '수단', overrides: { exchangeMethod: 'TRAVEL_CARD' as const } },
    { label: '결제자', overrides: { isPayerMe: false } },
  ])(
    '$label이 바뀌면 입력한 환율 대신 기본 환율을 다시 적용한다',
    ({ overrides }) => {
      const context = getDefaultExchangeRateContextKey({
        ...base,
        ...overrides,
      });
      expect(getEffectiveManualRate(manualRate, context)).toBeNull();
    },
  );
});

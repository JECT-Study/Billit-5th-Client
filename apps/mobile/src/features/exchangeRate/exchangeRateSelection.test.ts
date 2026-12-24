import { toggleExchangeRateSelection } from '@/features/exchangeRate/exchangeRateSelection';

it('관리 모드는 여러 개를 선택하고 다시 누르면 해제한다', () => {
  expect(toggleExchangeRateSelection('manage', ['1'], '2')).toEqual(['1', '2']);
  expect(toggleExchangeRateSelection('manage', ['1', '2'], '1')).toEqual(['2']);
});

it('선택 모드는 새로 누른 하나만 남긴다', () => {
  expect(toggleExchangeRateSelection('select', ['1'], '2')).toEqual(['2']);
  expect(toggleExchangeRateSelection('select', ['2'], '2')).toEqual([]);
});

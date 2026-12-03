export type ExchangeRateListMode = 'manage' | 'select';

export function toggleExchangeRateSelection(
  mode: ExchangeRateListMode,
  selectedIds: string[],
  exchangeRateId: string,
) {
  if (selectedIds.includes(exchangeRateId))
    return selectedIds.filter((id) => id !== exchangeRateId);
  return mode === 'select'
    ? [exchangeRateId]
    : [...selectedIds, exchangeRateId];
}

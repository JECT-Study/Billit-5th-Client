import { parseDecimal } from '@/features/expense/shared/expenseCalculation';

export function hasChangedReferenceExchangeRate(
  manualRate: string | null,
  referenceRate: string | undefined,
) {
  if (manualRate === null) return false;
  const referenceValue = referenceRate ? parseDecimal(referenceRate) : null;
  return referenceValue === null || parseDecimal(manualRate) !== referenceValue;
}

export type ManualRate = { context: string; value: string };

export function getEffectiveManualRate(
  manualRate: ManualRate | null,
  context: string,
) {
  return manualRate?.context === context ? manualRate.value : null;
}

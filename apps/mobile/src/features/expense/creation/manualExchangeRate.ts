import { parseDecimal } from '@/features/expense/shared/expenseCalculation';

export function hasChangedReferenceExchangeRate(
  manualRate: string | null,
  referenceRate: string | undefined,
) {
  if (manualRate === null) return false;
  const referenceValue = referenceRate ? parseDecimal(referenceRate) : null;
  return referenceValue === null || parseDecimal(manualRate) !== referenceValue;
}

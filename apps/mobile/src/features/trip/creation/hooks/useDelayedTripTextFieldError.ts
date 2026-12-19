import { useEffect, useState } from 'react';

import { getTripCreationTextFieldError } from '@/features/trip/shared/tripCreationSchema';

export const TRIP_TEXT_VALIDATION_DELAY_MS = 700;

export function useDelayedTripTextFieldError(
  field: 'name' | 'nickname',
  value: string,
) {
  const [checkedValue, setCheckedValue] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(
      () => setCheckedValue(value),
      TRIP_TEXT_VALIDATION_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [value]);

  function clearError() {
    setCheckedValue(null);
  }

  function validateNow() {
    setCheckedValue(value);
  }

  return {
    errorMessage:
      checkedValue === value
        ? getTripCreationTextFieldError(field, value)
        : undefined,
    clearError,
    validateNow,
  };
}

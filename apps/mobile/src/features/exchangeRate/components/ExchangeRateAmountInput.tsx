import { useController, type Control } from 'react-hook-form';
import { TextInput } from 'react-native';

import type { ExchangeRateForm } from '@/features/exchangeRate/exchangeRateSchema';
import {
  formatMoneyInput,
  unformatMoneyInput,
} from '@/features/expense/creation/moneyInput';
import { COLORS } from '@/theme/theme.generated';

type ExchangeRateAmountInputProps = {
  control: Control<ExchangeRateForm>;
  name: 'foreignAmount' | 'krwAmount';
  accessibilityLabel: string;
};

export function ExchangeRateAmountInput({
  control,
  name,
  accessibilityLabel,
}: ExchangeRateAmountInputProps) {
  const { field } = useController({ control, name });

  function handleChangeText(text: string) {
    field.onChange(unformatMoneyInput(text));
  }

  function handleBlur() {
    field.onBlur();
  }

  return (
    <TextInput
      accessibilityLabel={accessibilityLabel}
      value={formatMoneyInput(field.value)}
      onChangeText={handleChangeText}
      onBlur={handleBlur}
      keyboardType="decimal-pad"
      placeholder="0"
      placeholderTextColor={COLORS['gray-5']}
      className="border-sky-40 px-18 text-body-2 text-strong h-48 flex-1 border-b font-medium"
    />
  );
}

import { useId } from 'react';
import { Keyboard, Pressable, TextInput, View } from 'react-native';
import type { ReferenceExchangeRate } from '@/features/exchangeRate/exchangeRateSchema';
import { formatMoneyInput } from '@/features/expense/shared/moneyInput';
import type { Currency } from '@/shared/currency';
import { EXPENSE_INPUT_TEXT_STYLE } from '@/features/expense/shared/components/expenseInputStyle';
import { NumericKeyboardAccessory } from '@/features/expense/shared/components/NumericKeyboardAccessory';
import { CurrencyFlag } from '@/shared/ui/CurrencyFlag';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

export type ExpenseExchangeRateFieldProps = {
  currency: Currency | undefined;
  tripId: string | undefined;
  exchangeRate: string;
  referenceRate: ReferenceExchangeRate | null;
  isFetching: boolean;
  isError: boolean;
  onChangeExchangeRate: (value: string) => void;
  onFocusExchangeRate?: () => void;
  onBlurExchangeRate?: () => void;
  onPressMyRate?: () => void;
  rateError?: string;
  basisLabel?: string;
  notice?: string;
};

export const PREVIOUS_REFERENCE_RATE_NOTICE =
  '결제일 이전의 고시 환율을 적용했어요.';

export function ExpenseExchangeRateField({
  currency,
  tripId,
  exchangeRate,
  referenceRate,
  isFetching,
  isError,
  onChangeExchangeRate: handleChangeExchangeRate,
  onFocusExchangeRate: handleFocusExchangeRate,
  onBlurExchangeRate: handleBlurExchangeRate,
  onPressMyRate: handlePressMyRate,
  rateError,
  basisLabel,
  notice,
}: ExpenseExchangeRateFieldProps) {
  const keyboardAccessoryId = useId();
  function handleNumericSubmit() {
    Keyboard.dismiss();
  }
  return (
    <View className="gap-10">
      <View className="flex-row items-center justify-between gap-8">
        <Text className="text-label-1 text-secondary font-medium">환율</Text>
        {isError ? (
          <Text className="text-caption-1 text-red-alert-dark shrink text-right font-semibold">
            환율 정보를 불러오지 못했어요. 직접 입력해주세요.
          </Text>
        ) : basisLabel ? (
          <Text className="text-caption-2 text-muted shrink text-right">
            {basisLabel}
          </Text>
        ) : currency === 'KRW' ? (
          <Text className="text-caption-2 text-muted">원화 기준</Text>
        ) : referenceRate ? (
          <Text className="text-caption-2 text-muted shrink text-right">
            {referenceRate.provider === 'ECB'
              ? 'ECB(유럽중앙은행)'
              : referenceRate.provider}
            {' 기준 · '}
            {referenceRate.baseDate.replaceAll('-', '.')}
          </Text>
        ) : null}
      </View>
      <View className="h-48 flex-row items-center gap-8">
        <View className="flex-1 flex-row items-center gap-4">
          {currency ? <CurrencyFlag currency={currency} /> : null}
          <View className="border-sky-40 h-48 flex-1 flex-row items-center border-b px-4">
            <Text className="text-body-2 text-strong flex-1 font-medium">
              1
            </Text>
            <Text className="text-caption-1 text-strong">
              {currency ?? '통화'}
            </Text>
          </View>
        </View>
        <Text className="text-body-2 text-strong">=</Text>
        <View className="flex-1 flex-row items-center gap-4">
          <CurrencyFlag currency="KRW" />
          <View
            className="border-sky-40 h-48 flex-1 flex-row items-center border-b px-4"
            style={
              rateError
                ? { borderBottomColor: COLORS['red-alert-dark'] }
                : undefined
            }
          >
            <TextInput
              accessibilityLabel="원화 환율"
              value={formatMoneyInput(exchangeRate)}
              onChangeText={handleChangeExchangeRate}
              onFocus={handleFocusExchangeRate}
              onBlur={handleBlurExchangeRate}
              editable={currency !== 'KRW'}
              keyboardType="decimal-pad"
              inputAccessoryViewID={keyboardAccessoryId}
              returnKeyType="done"
              onSubmitEditing={handleNumericSubmit}
              placeholder="환율"
              placeholderTextColor={COLORS['gray-5']}
              className="text-strong flex-1 font-medium"
              style={EXPENSE_INPUT_TEXT_STYLE}
            />
            <Text className="text-caption-1 text-strong">KRW</Text>
          </View>
        </View>
      </View>
      {rateError ? (
        <Text
          accessibilityRole="alert"
          className="text-caption-2 text-red-alert-dark font-semibold"
        >
          {rateError}
        </Text>
      ) : null}
      {isFetching ? (
        <Text className="text-caption-1 text-secondary">
          결제일 기준 환율을 불러오고 있어요.
        </Text>
      ) : null}
      {notice ? (
        <Text className="text-caption-1 text-secondary">{notice}</Text>
      ) : null}
      {currency && currency !== 'KRW' && tripId ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !handlePressMyRate }}
          disabled={!handlePressMyRate}
          onPress={handlePressMyRate}
          className="rounded-12 border-sky-30 h-[34px] items-center justify-center border"
        >
          <Text className="text-label-1 text-sky-80 font-medium">
            내 환율 가져오기
          </Text>
        </Pressable>
      ) : null}
      <NumericKeyboardAccessory nativeID={keyboardAccessoryId} />
    </View>
  );
}

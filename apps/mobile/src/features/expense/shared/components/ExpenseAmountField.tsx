import type { RefObject } from 'react';
import {
  Animated,
  Pressable,
  View,
  type LayoutChangeEvent,
  type TextInput,
} from 'react-native';

import { ExpenseInput } from '@/features/expense/shared/components/ExpenseFormFields';
import {
  CURRENCY_OPTIONS,
  CURRENCY_SYMBOLS,
  type Currency,
} from '@/shared/currency';
import { DropdownMenu } from '@/shared/ui/DropdownMenu';
import { TriangleDownFillIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type ExpenseAmountFieldProps = {
  fieldRef: RefObject<View | null>;
  inputRef: RefObject<TextInput | null>;
  translateY: Animated.AnimatedInterpolation<number> | number;
  value: string;
  currency: Currency | undefined;
  errorMessage?: string;
  showErrorIcon: boolean;
  isCurrencyError: boolean;
  isCurrencyMenuOpen: boolean;
  onLayout: (event: LayoutChangeEvent) => void;
  onChangeText: (value: string) => void;
  onFocus: () => void;
  onToggleCurrencyMenu: () => void;
  onSelectCurrency: (value: string) => void;
};

/** 품목별 기록에서는 스크롤해도 위에 붙어 따라오도록 Animated.View로 감싼다. */
export function ExpenseAmountField({
  fieldRef,
  inputRef,
  translateY,
  value,
  currency,
  errorMessage,
  showErrorIcon,
  isCurrencyError,
  isCurrencyMenuOpen,
  onLayout: handleLayout,
  onChangeText: handleChangeText,
  onFocus: handleFocus,
  onToggleCurrencyMenu: handleToggleCurrencyMenu,
  onSelectCurrency: handleSelectCurrency,
}: ExpenseAmountFieldProps) {
  return (
    <Animated.View
      ref={fieldRef}
      collapsable={false}
      className="bg-white pb-24"
      onLayout={handleLayout}
      style={{ zIndex: 1, transform: [{ translateY }] }}
    >
      <ExpenseInput
        label="총 금액"
        inputRef={inputRef}
        onFocus={handleFocus}
        placeholder="최종 결제금액을 입력해주세요"
        value={value}
        onChangeText={handleChangeText}
        numeric
        errorMessage={errorMessage}
        showErrorIcon={showErrorIcon}
        prefix={currency ? CURRENCY_SYMBOLS[currency] : undefined}
        suffix={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="결제 통화 선택"
            accessibilityState={{ expanded: isCurrencyMenuOpen }}
            onPress={handleToggleCurrencyMenu}
            className="rounded-24 bg-gray-8 h-28 flex-row items-center pl-12 pr-8"
            style={
              isCurrencyError
                ? { backgroundColor: COLORS['red-alert-dark'] }
                : undefined
            }
          >
            <Text className="text-label-1 font-medium text-white">
              {CURRENCY_OPTIONS.find((option) => option.value === currency)
                ?.label ?? '통화 선택'}
            </Text>
            <TriangleDownFillIcon color={COLORS.white} />
          </Pressable>
        }
      />
      {isCurrencyMenuOpen ? (
        <View
          className="top-30 absolute right-0 w-[148px]"
          style={{ zIndex: 2 }}
        >
          <DropdownMenu
            options={CURRENCY_OPTIONS}
            selectedValue={currency}
            onSelect={handleSelectCurrency}
          />
        </View>
      ) : null}
    </Animated.View>
  );
}

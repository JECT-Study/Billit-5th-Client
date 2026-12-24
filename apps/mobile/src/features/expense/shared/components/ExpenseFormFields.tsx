import { useId, useState, type ReactNode, type Ref } from 'react';
import { Keyboard, Pressable, TextInput, View } from 'react-native';

import { InfoWarningIcon, TriangleDownFillIcon } from '@/shared/ui/icons';
import { EXPENSE_INPUT_TEXT_STYLE } from '@/features/expense/shared/components/expenseInputStyle';
import { NumericKeyboardAccessory } from '@/features/expense/shared/components/NumericKeyboardAccessory';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';
import {
  formatMoneyInput,
  unformatMoneyInput,
} from '@/features/expense/shared/moneyInput';

export function ExpenseInput({
  label,
  placeholder,
  value,
  onChangeText,
  numeric,
  suffix,
  prefix,
  maxLength,
  errorMessage,
  showErrorIcon,
  inputAccessory,
  showCharacterCount = true,
  onFocus: handleFocus,
  onBlur: handleBlur,
  inputRef,
  onSubmitEditing: handleSubmitEditing,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
  numeric?: boolean;
  suffix?: ReactNode;
  prefix?: string;
  maxLength?: number;
  errorMessage?: string;
  showErrorIcon?: boolean;
  inputAccessory?: ReactNode;
  showCharacterCount?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  inputRef?: Ref<TextInput>;
  onSubmitEditing?: () => void;
}) {
  const hasNextInput = Boolean(handleSubmitEditing);
  const keyboardAccessoryId = useId();
  const [isLengthExceeded, setIsLengthExceeded] = useState(false);
  const displayedError =
    errorMessage ??
    (maxLength !== undefined && (isLengthExceeded || value.length > maxLength)
      ? `공백 포함 최대 ${maxLength}자까지 입력해주세요.`
      : undefined);
  function handleChangeText(text: string) {
    if (maxLength !== undefined) {
      setIsLengthExceeded(text.length > maxLength);
      const isReducingLongValue =
        value.length > maxLength && text.length < value.length;
      if (
        text.length > maxLength &&
        value.length >= maxLength &&
        !isReducingLongValue
      )
        return;
      onChangeText(isReducingLongValue ? text : text.slice(0, maxLength));
      return;
    }
    onChangeText(numeric ? unformatMoneyInput(text) : text);
  }
  function handleInputSubmit() {
    if (numeric) Keyboard.dismiss();
    else handleSubmitEditing?.();
  }
  return (
    <View className="gap-10">
      <View className="flex-row items-center justify-between">
        <Text className="text-label-1 text-secondary font-medium">{label}</Text>
        {suffix}
      </View>
      <View
        className="rounded-12 border-gray-2 px-18 h-48 flex-row items-center border bg-white"
        style={
          displayedError ? { borderColor: COLORS['red-alert'] } : undefined
        }
      >
        {prefix ? (
          <Text className="text-body-2 text-strong mr-6 font-medium">
            {prefix}
          </Text>
        ) : null}
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          value={numeric ? formatMoneyInput(value) : value}
          onChangeText={handleChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          onSubmitEditing={handleInputSubmit}
          returnKeyType={numeric ? 'done' : hasNextInput ? 'next' : undefined}
          submitBehavior={hasNextInput ? 'submit' : undefined}
          placeholder={placeholder}
          placeholderTextColor={COLORS['gray-5']}
          keyboardType={numeric ? 'decimal-pad' : 'default'}
          inputAccessoryViewID={numeric ? keyboardAccessoryId : undefined}
          underlineColorAndroid="transparent"
          maxLength={
            maxLength === undefined
              ? undefined
              : Math.max(maxLength + 1, value.length)
          }
          className="text-strong flex-1 font-medium"
          style={EXPENSE_INPUT_TEXT_STYLE}
        />
        {showErrorIcon && errorMessage ? (
          <InfoWarningIcon color={COLORS['red-alert-dark']} />
        ) : null}
        {maxLength !== undefined && showCharacterCount ? (
          <Text className="text-caption-2 text-secondary ml-8 font-semibold">
            {value.length}/{maxLength}
          </Text>
        ) : null}
        {inputAccessory}
      </View>
      {displayedError ? (
        <Text
          accessibilityRole="alert"
          className="text-caption-2 text-red-alert-dark font-semibold"
        >
          {displayedError}
        </Text>
      ) : null}
      {numeric ? (
        <NumericKeyboardAccessory nativeID={keyboardAccessoryId} />
      ) : null}
    </View>
  );
}

export function ExpenseSelectionRow({
  label,
  value,
  onPress,
  errorMessage,
}: {
  label: string;
  value: string;
  onPress?: () => void;
  errorMessage?: string;
}) {
  const isError = Boolean(errorMessage);
  function handlePress() {
    onPress?.();
  }
  return (
    <View className="gap-10">
      <Text className="text-label-1 text-secondary font-medium">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${value}`}
        disabled={!onPress}
        onPress={handlePress}
        className="border-gray-3 px-18 h-48 flex-row items-center justify-between border-b"
        style={
          isError ? { borderBottomColor: COLORS['red-alert-dark'] } : undefined
        }
      >
        <Text
          className={`text-body-2 font-medium ${isError ? 'text-red-alert-dark' : 'text-strong'}`}
        >
          {value}
        </Text>
        <TriangleDownFillIcon
          color={isError ? COLORS['red-alert-dark'] : COLORS['gray-6']}
        />
      </Pressable>
      {errorMessage ? (
        <Text
          accessibilityRole="alert"
          className="text-caption-2 text-red-alert-dark font-semibold"
        >
          {errorMessage}
        </Text>
      ) : null}
    </View>
  );
}

import type { RefObject } from 'react';
import { Pressable, View } from 'react-native';

import { ExpenseInput } from '@/features/expense/shared/components/ExpenseFormFields';
import { EXPENSE_NAME_MAX_LENGTH } from '@/features/expense/shared/expenseValidation';
import { DropdownMenu } from '@/shared/ui/DropdownMenu';
import { TriangleDownFillIcon } from '@/shared/ui/icons';
import { COLORS } from '@/theme/theme.generated';

const EXPENSE_NAME_OPTIONS = ['밥', '교통', '음료', '쇼핑'].map((value) => ({
  value,
  label: value,
}));

type ExpenseNameFieldProps = {
  fieldRef: RefObject<View | null>;
  value: string;
  errorMessage?: string;
  isMenuOpen: boolean;
  onChangeText: (value: string) => void;
  onSelectOption: (value: string) => void;
  onSubmitEditing: () => void;
  onFocus: () => void;
  onBlur: () => void;
  onToggleMenu: () => void;
};

export function ExpenseNameField({
  fieldRef,
  value,
  errorMessage,
  isMenuOpen,
  onChangeText: handleChangeText,
  onSelectOption: handleSelectOption,
  onSubmitEditing: handleSubmitEditing,
  onFocus: handleFocus,
  onBlur: handleBlur,
  onToggleMenu: handleToggleMenu,
}: ExpenseNameFieldProps) {
  return (
    <View
      ref={fieldRef}
      collapsable={false}
      className="mb-24"
      style={{ zIndex: 3 }}
    >
      <ExpenseInput
        label="지출명"
        placeholder="지출 항목명을 입력해주세요"
        value={value}
        errorMessage={errorMessage}
        onChangeText={handleChangeText}
        onSubmitEditing={handleSubmitEditing}
        onFocus={handleFocus}
        onBlur={handleBlur}
        maxLength={EXPENSE_NAME_MAX_LENGTH}
        showCharacterCount={false}
        inputAccessory={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="지출명 기본 항목 선택"
            accessibilityState={{ expanded: isMenuOpen }}
            hitSlop={8}
            onPress={handleToggleMenu}
          >
            <TriangleDownFillIcon color={COLORS['gray-6']} />
          </Pressable>
        }
      />
      {isMenuOpen ? (
        <View
          className="absolute right-0 top-[78px] w-[148px]"
          style={{ zIndex: 4 }}
        >
          <DropdownMenu
            options={EXPENSE_NAME_OPTIONS}
            onSelect={handleSelectOption}
          />
        </View>
      ) : null}
    </View>
  );
}

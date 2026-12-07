import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { ExpenseSelectionRow } from '@/features/expense/shared/components/ExpenseFormFields';
import {
  formatMoneyInput,
  unformatMoneyInput,
} from '@/features/expense/shared/moneyInput';
import {
  EXPENSE_ITEM_NAME_MAX_LENGTH,
  validateExpenseItem,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import { ExpenseParticipantChips } from '@/features/expense/shared/components/ExpenseParticipantChips';
import type { Participant } from '@/features/trip/tripDetailSchema';
import type { Currency } from '@/shared/currency';
import ExpenseItemRemoveIcon from '@/assets/icons/expense-item-remove.svg';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  items: ExpenseItemInput[];
  participants: Participant[];
  currency: Currency | undefined;
  getName: (participant: Participant) => string;
  onChange: (id: string, values: Partial<ExpenseItemInput>) => void;
  onRemove: (id: string) => void;
  onAdd: () => void;
  onSelect: (id: string) => void;
};

export function ExpenseItemFields({
  items,
  participants,
  currency,
  getName,
  onChange,
  onRemove,
  onAdd: handleAdd,
  onSelect,
}: Props) {
  const [focusedItemId, setFocusedItemId] = useState<string | null>(null);

  return (
    <View className="gap-12">
      {items.map((item) => {
        const isNameExpanded =
          focusedItemId === item.id || item.name.length > 0;
        const itemValidation = validateExpenseItem(item, currency);
        const isNameError = item.name.length > 0 && !itemValidation.isNameValid;
        const isAmountError =
          Boolean(item.amount) && itemValidation.amount === null;
        const isDiscountError =
          Boolean(item.discount) &&
          (itemValidation.discount === null ||
            (itemValidation.amount !== null &&
              itemValidation.discount > itemValidation.amount));
        return (
          <View key={item.id} className="gap-12">
            <View className="flex-row items-center justify-between gap-8 px-4">
              <View
                className="flex-row items-center gap-8"
                style={{ flexShrink: 1 }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="품목 삭제"
                  onPress={() => onRemove(item.id)}
                >
                  <ExpenseItemRemoveIcon />
                </Pressable>
                <View
                  style={{ width: isNameExpanded ? 196 : 79, flexShrink: 1 }}
                >
                  <TextInput
                    accessibilityLabel="품목명"
                    placeholder="품목명"
                    placeholderTextColor={COLORS['gray-5']}
                    value={item.name}
                    maxLength={EXPENSE_ITEM_NAME_MAX_LENGTH}
                    onFocus={() => setFocusedItemId(item.id)}
                    onBlur={() =>
                      setFocusedItemId((current) =>
                        current === item.id ? null : current,
                      )
                    }
                    onChangeText={(name) => onChange(item.id, { name })}
                    style={{
                      textAlign: isNameExpanded ? 'left' : 'center',
                      color:
                        focusedItemId !== item.id && item.name
                          ? 'transparent'
                          : COLORS['gray-8'],
                    }}
                    className="border-gray-3 text-strong h-30 border-b p-0 px-10"
                  />
                  {focusedItemId !== item.id && item.name ? (
                    <Text
                      pointerEvents="none"
                      numberOfLines={1}
                      ellipsizeMode="tail"
                      className="text-strong h-30 absolute inset-x-10 top-0 leading-[30px]"
                    >
                      {item.name}
                    </Text>
                  ) : null}
                </View>
              </View>
              <TextInput
                accessibilityLabel="품목 금액"
                placeholder="금액"
                placeholderTextColor={COLORS['gray-5']}
                keyboardType="decimal-pad"
                value={formatMoneyInput(item.amount)}
                onChangeText={(value) =>
                  onChange(item.id, { amount: unformatMoneyInput(value) })
                }
                className="border-gray-3 text-strong h-30 w-[79px] border-b p-0 text-center"
              />
            </View>
            {isNameError ? (
              <Text
                accessibilityRole="alert"
                className="text-caption-2 text-red-alert-dark"
              >
                최소 1자 ~ 공백 포함 {EXPENSE_ITEM_NAME_MAX_LENGTH}자로
                입력해주세요.
              </Text>
            ) : null}
            {isAmountError ? (
              <Text
                accessibilityRole="alert"
                className="text-caption-2 text-red-alert-dark"
              >
                통화 단위에 맞는 품목 금액을 입력해주세요.
              </Text>
            ) : null}
            {item.name.length > 0 ? (
              <>
                <ExpenseSelectionRow
                  label="정산 대상자"
                  value="선택하기"
                  onPress={() => onSelect(item.id)}
                />
                <ExpenseParticipantChips
                  participants={participants}
                  selectedIds={item.participantIds}
                  getName={getName}
                />
                <View className="flex-row items-center justify-between">
                  <Text className="text-label-1 text-secondary font-medium">
                    품목 할인 (선택)
                  </Text>
                  <TextInput
                    accessibilityLabel="품목 할인"
                    placeholder="금액"
                    placeholderTextColor={COLORS['gray-5']}
                    keyboardType="decimal-pad"
                    value={formatMoneyInput(item.discount)}
                    onChangeText={(value) =>
                      onChange(item.id, { discount: unformatMoneyInput(value) })
                    }
                    className="border-gray-3 text-strong h-30 w-[79px] border-b p-0 text-center"
                  />
                </View>
                {isDiscountError ? (
                  <Text
                    accessibilityRole="alert"
                    className="text-caption-2 text-red-alert-dark"
                  >
                    {itemValidation.discount === null
                      ? '통화 단위에 맞는 품목 할인 금액을 입력해주세요.'
                      : '품목 할인은 품목 금액 이하로 입력해주세요.'}
                  </Text>
                ) : null}
              </>
            ) : null}
          </View>
        );
      })}
      <Pressable
        accessibilityRole="button"
        onPress={handleAdd}
        className="rounded-12 border-sky-30 h-[34px] items-center justify-center border"
      >
        <Text className="text-label-1 text-sky-80 font-medium">
          품목 추가하기
        </Text>
      </Pressable>
    </View>
  );
}

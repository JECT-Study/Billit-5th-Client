import { useState, type RefObject } from 'react';
import { Pressable, type ScrollView, View } from 'react-native';

import { ExpenseItemFields } from '@/features/expense/shared/components/ExpenseItemFields';
import type { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import type { useExpenseItems } from '@/features/expense/shared/hooks/useExpenseItems';
import type { Participant } from '@/features/trip/tripDetailSchema';
import type { Currency } from '@/shared/currency';
import { CaretDownMdIcon, CaretUpMdIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  itemForm: ReturnType<typeof useExpenseItems>;
  participants: Participant[];
  currency: Currency | undefined;
  getName: (participant: Participant) => string;
  showRequiredErrors?: boolean;
  scrollRef?: RefObject<ScrollView | null>;
  onErrorFieldRef?: (key: string, view: View | null) => void;
};

export function ExpenseItemSection({
  itemForm,
  participants,
  currency,
  getName,
  showRequiredErrors = false,
  scrollRef,
  onErrorFieldRef: handleErrorFieldRef,
}: Props) {
  const {
    items,
    handleUpdateItem,
    handleOpenItemParticipants,
    handleAddItem,
    handleRemoveItem,
  } = itemForm;
  return (
    <View className="gap-12">
      <ExpenseItemFields
        items={items}
        participants={participants}
        currency={currency}
        getName={getName}
        onChange={handleUpdateItem}
        onSelect={handleOpenItemParticipants}
        isParticipantSheetOpen={itemForm.isItemSheetOpen}
        showRequiredErrors={showRequiredErrors}
        scrollRef={scrollRef}
        onErrorFieldRef={handleErrorFieldRef}
        onAdd={handleAddItem}
        onRemove={handleRemoveItem}
      />
    </View>
  );
}

export function ExpenseRemainderSection({
  itemForm,
  validation,
  difference,
}: {
  itemForm: ReturnType<typeof useExpenseItems>;
  validation: ReturnType<typeof validateExpenseItems> | null;
  difference: string;
}) {
  const [isRemainderExplanationOpen, setIsRemainderExplanationOpen] =
    useState(false);
  const { items, handleDistributeRemainder } = itemForm;
  const hasRemainderItem = items.some((item) => item.isRemainderItem);
  const displayRemainder = validation?.displayRemainder;
  const shouldShowRemainderAction =
    items.some((item) => item.amount !== '') &&
    displayRemainder !== null &&
    displayRemainder !== undefined &&
    (displayRemainder > 0n || (displayRemainder === 0n && hasRemainderItem));
  const canDistributeRemainder =
    displayRemainder !== null &&
    displayRemainder !== undefined &&
    displayRemainder > 0n &&
    validation?.amountStatus === 'distributable';
  const remainderColor =
    displayRemainder === 0n ? COLORS['gray-6'] : COLORS['red-alert-dark'];
  return (
    <>
      {shouldShowRemainderAction ? (
        <View className="gap-10">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="남은 금액 안내"
            accessibilityState={{ expanded: isRemainderExplanationOpen }}
            onPress={() => setIsRemainderExplanationOpen((current) => !current)}
            className="flex-row items-center justify-between"
          >
            <Text
              className="text-label-1 font-medium"
              style={{ color: remainderColor }}
            >
              남은 금액 {difference}
            </Text>
            {isRemainderExplanationOpen ? (
              <CaretUpMdIcon color={remainderColor} />
            ) : (
              <CaretDownMdIcon color={remainderColor} />
            )}
          </Pressable>
          {isRemainderExplanationOpen ? (
            <Text className="text-label-1 text-secondary">
              세금, 봉사료, 팁 등 함께 나눌 금액은 1/N 분배로 정리해요.
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canDistributeRemainder }}
            disabled={!canDistributeRemainder}
            onPress={() =>
              displayRemainder !== null &&
              displayRemainder !== undefined &&
              handleDistributeRemainder(displayRemainder)
            }
            className={`rounded-12 h-[34px] items-center justify-center border ${canDistributeRemainder ? 'border-sky-30' : 'border-gray-2'}`}
          >
            <Text
              className={`text-label-1 font-medium ${canDistributeRemainder ? 'text-sky-80' : 'text-secondary'}`}
            >
              {displayRemainder > 0n
                ? '남은 금액 1/n 분배하기'
                : '남은 금액 1/n 분배완료'}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

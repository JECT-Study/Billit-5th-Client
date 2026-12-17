import type { RefObject } from 'react';
import { View, type LayoutChangeEvent, type ScrollView } from 'react-native';

import { ExpenseInput } from '@/features/expense/shared/components/ExpenseFormFields';
import {
  ExpenseItemSection,
  ExpenseRemainderSection,
} from '@/features/expense/shared/components/ExpenseItemSection';
import type { validateExpenseItems } from '@/features/expense/shared/expenseItemValidation';
import type { useExpenseItems } from '@/features/expense/shared/hooks/useExpenseItems';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { CURRENCY_SYMBOLS, type Currency } from '@/shared/currency';

type ExpenseByItemFieldsProps = {
  itemForm: ReturnType<typeof useExpenseItems>;
  itemResult: ReturnType<typeof validateExpenseItems> | null;
  participants: Participant[];
  currency: Currency | undefined;
  getName: (participant: Participant) => string;
  showRequiredErrors: boolean;
  scrollRef: RefObject<ScrollView | null>;
  discountFieldRef: RefObject<View | null>;
  discount: string;
  discountError?: string;
  difference: string;
  onChangeDiscount: (value: string) => void;
  onErrorFieldRef: (key: string, view: View | null) => void;
  onPaymentDividerLayout: (event: LayoutChangeEvent) => void;
};

/** 품목별 기록일 때만 보이는 품목, 전체 할인, 남은 금액과 결제 정보 구분선. */
export function ExpenseByItemFields({
  itemForm,
  itemResult,
  participants,
  currency,
  getName,
  showRequiredErrors,
  scrollRef,
  discountFieldRef,
  discount,
  discountError,
  difference,
  onChangeDiscount: handleChangeDiscount,
  onErrorFieldRef: handleErrorFieldRef,
  onPaymentDividerLayout: handlePaymentDividerLayout,
}: ExpenseByItemFieldsProps) {
  return (
    <>
      <ExpenseItemSection
        itemForm={itemForm}
        participants={participants}
        currency={currency}
        getName={getName}
        showRequiredErrors={showRequiredErrors}
        scrollRef={scrollRef}
        onErrorFieldRef={handleErrorFieldRef}
      />
      <View ref={discountFieldRef} collapsable={false}>
        <ExpenseInput
          label="전체 할인 금액 (선택)"
          placeholder="쿠폰 등 전체 할인금액을 입력해주세요"
          value={discount}
          onChangeText={handleChangeDiscount}
          numeric
          errorMessage={discountError}
          prefix={currency ? CURRENCY_SYMBOLS[currency] : undefined}
        />
      </View>
      <ExpenseRemainderSection
        itemForm={itemForm}
        validation={itemResult}
        difference={difference}
      />
      <View
        className="bg-gray-3 h-6"
        style={{ marginHorizontal: -24 }}
        onLayout={handlePaymentDividerLayout}
      />
    </>
  );
}

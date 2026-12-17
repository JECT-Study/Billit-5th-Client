import type { RefObject } from 'react';
import { Pressable, View } from 'react-native';

import { ExpenseSelectionRow } from '@/features/expense/shared/components/ExpenseFormFields';
import { ExpenseParticipantChips } from '@/features/expense/shared/components/ExpenseParticipantChips';
import { PAYMENT_METHOD_OPTIONS } from '@/features/expense/shared/paymentMethod';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { CalendarIcon, TriangleDownFillIcon } from '@/shared/ui/icons';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

type Props = {
  payment: string;
  setPayment: (value: string) => void;
  splitType: 'EQUAL' | 'BY_ITEM';
  participants: Participant[];
  selectedParticipants: string[];
  selectedPayer: Participant | undefined;
  participantName: (participant: Participant) => string;
  onOpenParticipants: () => void;
  onOpenPayer: () => void;
  dateFieldRef: RefObject<View | null>;
  onOpenDatePicker: () => void;
  paidDate: string;
  showRequiredErrors?: boolean;
  participantFieldRef?: RefObject<View | null>;
  payerFieldRef?: RefObject<View | null>;
};

export function ExpensePaymentFields({
  payment,
  setPayment,
  splitType,
  participants,
  selectedParticipants,
  selectedPayer,
  participantName,
  onOpenParticipants: handleOpenParticipants,
  onOpenPayer: handleOpenPayer,
  dateFieldRef,
  onOpenDatePicker: handleOpenDatePicker,
  paidDate,
  showRequiredErrors = false,
  participantFieldRef,
  payerFieldRef,
}: Props) {
  return (
    <View className="gap-24">
      <View className="mt-8 gap-14">
        <Text className="text-label-1 text-secondary font-medium">
          지출수단
        </Text>
        <View className="flex-row gap-8">
          {PAYMENT_METHOD_OPTIONS.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: payment === option }}
              onPress={() => setPayment(option)}
              className={`rounded-8 h-[46px] flex-1 items-center justify-center ${payment === option ? 'bg-gray-7' : 'border-gray-2 border bg-white'}`}
            >
              <Text
                className={`text-body-2 font-medium ${payment === option ? 'text-white' : 'text-secondary'}`}
              >
                {option}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      {splitType === 'EQUAL' ? (
        <View className="gap-10" ref={participantFieldRef} collapsable={false}>
          <ExpenseSelectionRow
            label="정산 대상자"
            value="선택"
            errorMessage={
              showRequiredErrors && selectedParticipants.length === 0
                ? '정산 대상자를 선택해주세요.'
                : undefined
            }
            onPress={handleOpenParticipants}
          />
          <ExpenseParticipantChips
            participants={participants}
            selectedIds={selectedParticipants}
            getName={participantName}
            animateChanges
          />
        </View>
      ) : null}
      <View ref={payerFieldRef} collapsable={false}>
        <ExpenseSelectionRow
          label="결제자"
          value={selectedPayer ? participantName(selectedPayer) : '선택'}
          errorMessage={
            showRequiredErrors && !selectedPayer
              ? '결제자를 선택해주세요.'
              : undefined
          }
          onPress={handleOpenPayer}
        />
      </View>
      <View className="gap-10">
        <Text className="text-label-1 text-secondary font-medium">
          결제 일시
        </Text>
        <View ref={dateFieldRef} collapsable={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="결제 일시 선택"
            onPress={handleOpenDatePicker}
            className="rounded-8 border-gray-2 px-18 h-[44px] flex-row items-center gap-8 border"
          >
            <CalendarIcon color={COLORS['gray-6']} />
            <Text className="text-label-1 text-strong flex-1 font-medium">
              {paidDate.replaceAll('-', '.')}
            </Text>
            <TriangleDownFillIcon color={COLORS['gray-6']} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

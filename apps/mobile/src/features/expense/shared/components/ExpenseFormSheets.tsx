import { ExpenseParticipantSheet } from '@/features/expense/shared/components/ExpenseParticipantSheet';
import type { ExpenseFormFields } from '@/features/expense/shared/hooks/useExpenseFormFields';

type ExpenseFormSheetsProps = Pick<
  ExpenseFormFields,
  'participantForm' | 'itemForm'
>;

/** 정산 대상자, 품목 부담자, 결제자를 고르는 시트. */
export function ExpenseFormSheets({
  participantForm,
  itemForm,
}: ExpenseFormSheetsProps) {
  const {
    participants,
    payerOptions,
    pendingParticipants,
    pendingPayerId,
    isParticipantSheetOpen,
    isPayerSheetOpen,
    participantName,
  } = participantForm;
  return (
    <>
      <ExpenseParticipantSheet
        visible={isParticipantSheetOpen}
        mode="participants"
        participants={participants}
        selectedIds={pendingParticipants}
        getName={participantName}
        onSelect={participantForm.handleToggleParticipant}
        onToggleAll={participantForm.handleToggleAllParticipants}
        onClose={participantForm.handleCloseParticipants}
        onConfirm={participantForm.handleConfirmParticipants}
      />
      <ExpenseParticipantSheet
        visible={itemForm.isItemSheetOpen}
        mode="participants"
        participants={participants}
        selectedIds={itemForm.pendingItemParticipants}
        getName={participantName}
        onSelect={itemForm.handleToggleItemParticipant}
        onToggleAll={itemForm.handleToggleAllItemParticipants}
        onClose={itemForm.handleCloseItemParticipants}
        onConfirm={itemForm.handleConfirmItemParticipants}
      />
      <ExpenseParticipantSheet
        visible={isPayerSheetOpen}
        mode="payer"
        participants={payerOptions}
        selectedIds={pendingPayerId ? [pendingPayerId] : []}
        getName={participantName}
        onSelect={participantForm.handleSelectPayer}
        onClose={participantForm.handleClosePayer}
        onConfirm={participantForm.handleConfirmPayer}
      />
    </>
  );
}

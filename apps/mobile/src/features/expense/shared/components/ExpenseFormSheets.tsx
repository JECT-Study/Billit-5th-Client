import { ExpenseParticipantSheet } from '@/features/expense/shared/components/ExpenseParticipantSheet';
import type { ExpenseFormFields } from '@/features/expense/shared/hooks/useExpenseFormFields';

type ExpenseFormSheetsProps = Pick<
  ExpenseFormFields,
  'participantForm' | 'itemForm'
> & {
  // 시트에서 선택을 확인한 뒤 부른다.
  onConfirmSelection?: () => void;
};

/** 정산 대상자, 품목 부담자, 결제자를 고르는 시트. */
export function ExpenseFormSheets({
  participantForm,
  itemForm,
  onConfirmSelection,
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

  function handleConfirmParticipants() {
    participantForm.handleConfirmParticipants();
    onConfirmSelection?.();
  }
  function handleConfirmItemParticipants() {
    itemForm.handleConfirmItemParticipants();
    onConfirmSelection?.();
  }
  function handleConfirmPayer() {
    participantForm.handleConfirmPayer();
    onConfirmSelection?.();
  }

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
        onConfirm={handleConfirmParticipants}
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
        onConfirm={handleConfirmItemParticipants}
      />
      <ExpenseParticipantSheet
        visible={isPayerSheetOpen}
        mode="payer"
        participants={payerOptions}
        selectedIds={pendingPayerId ? [pendingPayerId] : []}
        getName={participantName}
        onSelect={participantForm.handleSelectPayer}
        onClose={participantForm.handleClosePayer}
        onConfirm={handleConfirmPayer}
      />
    </>
  );
}

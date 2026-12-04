import { randomUUID } from 'expo-crypto';
import { useState } from 'react';

import {
  getItemParticipantIds,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import type { Participant } from '@/features/trip/tripDetailSchema';

function emptyItem(): ExpenseItemInput {
  return {
    id: randomUUID(),
    name: '',
    amount: '',
    discount: '',
    participantIds: [],
  };
}

export function useExpenseItems(participants: Participant[]) {
  const [items, setItems] = useState<ExpenseItemInput[]>(() => [emptyItem()]);
  const [itemSheetId, setItemSheetId] = useState<string | null>(null);
  const [pendingItemParticipants, setPendingItemParticipants] = useState<
    string[]
  >([]);
  const [isDistributeRemainder, setDistributeRemainder] = useState(false);
  const [isRemainderExplanationOpen, setIsRemainderExplanationOpen] =
    useState(false);

  function handleUpdateItem(id: string, values: Partial<ExpenseItemInput>) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...values } : item)),
    );
  }
  function handleAddItem() {
    setItems((current) => [...current, emptyItem()]);
  }
  function handleRemoveItem(id: string) {
    setItems((current) =>
      current.length > 1
        ? current.filter((item) => item.id !== id)
        : [emptyItem()],
    );
  }
  function handleOpenItemParticipants(id: string) {
    setPendingItemParticipants(
      items.find((item) => item.id === id)?.participantIds ?? [],
    );
    setItemSheetId(id);
  }
  function handleToggleItemParticipant(id: string) {
    setPendingItemParticipants((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }
  function handleToggleAllItemParticipants() {
    setPendingItemParticipants((current) =>
      current.length === participants.length
        ? []
        : participants.map((participant) => participant.tripMemberId),
    );
  }
  function handleCloseItemParticipants() {
    setItemSheetId(null);
  }
  function handleConfirmItemParticipants() {
    if (itemSheetId)
      handleUpdateItem(itemSheetId, {
        participantIds: pendingItemParticipants,
      });
    setItemSheetId(null);
  }
  function resetRemainder() {
    setDistributeRemainder(false);
    setIsRemainderExplanationOpen(false);
  }
  function handleToggleRemainder() {
    setDistributeRemainder((value) => !value);
  }
  function handleToggleRemainderExplanation() {
    setIsRemainderExplanationOpen((value) => !value);
  }

  return {
    items,
    itemParticipants: getItemParticipantIds(items),
    isItemSheetOpen: itemSheetId !== null,
    pendingItemParticipants,
    isDistributeRemainder,
    isRemainderExplanationOpen,
    handleUpdateItem,
    handleAddItem,
    handleRemoveItem,
    handleOpenItemParticipants,
    handleToggleItemParticipant,
    handleToggleAllItemParticipants,
    handleCloseItemParticipants,
    handleConfirmItemParticipants,
    resetRemainder,
    handleToggleRemainder,
    handleToggleRemainderExplanation,
  };
}

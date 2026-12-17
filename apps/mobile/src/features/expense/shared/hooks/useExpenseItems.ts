import { randomUUID } from 'expo-crypto';
import { useState } from 'react';
import { Keyboard } from 'react-native';

import {
  getItemParticipantIds,
  type ExpenseItemInput,
} from '@/features/expense/shared/expenseItemValidation';
import { decimalString } from '@/features/expense/shared/expenseCalculation';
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

export function makeRemainderItem(
  items: ExpenseItemInput[],
  amount: bigint,
  id: string,
): ExpenseItemInput {
  return {
    id,
    name: '기타',
    amount: decimalString(amount).replace(/\.00$/, ''),
    discount: '',
    participantIds: getItemParticipantIds(items),
    isRemainderItem: true,
  };
}

// initialItems는 처음 렌더링할 때만 읽는다.
export function useExpenseItems(
  participants: Participant[],
  initialItems: ExpenseItemInput[] = [],
) {
  const [items, setItems] = useState<ExpenseItemInput[]>(() =>
    initialItems.length > 0 ? initialItems : [emptyItem()],
  );
  const [itemSheetId, setItemSheetId] = useState<string | null>(null);
  const [pendingItemParticipants, setPendingItemParticipants] = useState<
    string[]
  >([]);

  function handleUpdateItem(id: string, values: Partial<ExpenseItemInput>) {
    setItems((current) =>
      current.map((item) => (item.id === id ? { ...item, ...values } : item)),
    );
  }
  function handleAddItem() {
    setItems((current) => [...current, emptyItem()]);
  }
  function handleReplaceItems(newItems: ExpenseItemInput[]) {
    setItems(newItems.length > 0 ? newItems : [emptyItem()]);
  }
  function handleDistributeRemainder(amount: bigint) {
    if (amount <= 0n) return;
    setItems((current) => [
      ...current,
      makeRemainderItem(current, amount, randomUUID()),
    ]);
  }
  function handleRemoveItem(id: string) {
    setItems((current) =>
      current.length > 1
        ? current.filter((item) => item.id !== id)
        : [emptyItem()],
    );
  }
  function handleOpenItemParticipants(id: string) {
    // 입력 중에 시트를 열면 iOS가 시트를 닫은 뒤 그 입력란에 다시 포커스를 준다.
    Keyboard.dismiss();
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
  return {
    items,
    itemParticipants: getItemParticipantIds(items),
    isItemSheetOpen: itemSheetId !== null,
    pendingItemParticipants,
    handleUpdateItem,
    handleAddItem,
    handleReplaceItems,
    handleDistributeRemainder,
    handleRemoveItem,
    handleOpenItemParticipants,
    handleToggleItemParticipant,
    handleToggleAllItemParticipants,
    handleCloseItemParticipants,
    handleConfirmItemParticipants,
  };
}

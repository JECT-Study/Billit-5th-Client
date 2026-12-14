import { useState } from 'react';
import { Keyboard } from 'react-native';

import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import { formatParticipantNickname } from '@/features/trip/detail/tripDetailDisplay';
import type { Participant, TripDetail } from '@/features/trip/tripDetailSchema';

type InitialParticipants = {
  participantIds: string[];
  payerId: string;
};

// initial은 처음 렌더링할 때만 읽는다.
export function useExpenseParticipants(
  trip: TripDetail | undefined,
  initial?: InitialParticipants,
) {
  const currentMemberId = useCurrentMemberId(trip);
  const [selectedParticipants, setSelectedParticipants] = useState<string[]>(
    () => initial?.participantIds ?? [],
  );
  const [pendingParticipants, setPendingParticipants] = useState<string[]>([]);
  const [isParticipantSheetOpen, setIsParticipantSheetOpen] = useState(false);
  const [isPayerSheetOpen, setIsPayerSheetOpen] = useState(false);
  const [payerId, setPayerId] = useState<string | null>(
    () => initial?.payerId ?? null,
  );
  const [pendingPayerId, setPendingPayerId] = useState<string | null>(null);
  // 수정 전 부담자는 나갔거나 탈퇴했어도 서버가 다시 받아주므로(EXP-07) 목록에 남겨 유지하거나 해제할 수 있게 한다.
  const participants = (trip?.participants ?? []).filter(
    (p) =>
      p.participantStatus === 'MEMBER' ||
      p.participantStatus === 'GUEST' ||
      Boolean(initial?.participantIds.includes(p.tripMemberId)),
  );
  const currentParticipant = participants.find(
    (p) =>
      p.participantStatus === 'MEMBER' &&
      p.memberId !== null &&
      p.memberId === currentMemberId,
  );
  const effectivePayerId = payerId ?? currentParticipant?.tripMemberId ?? null;
  // 원래 결제자는 나갔거나 탈퇴했어도 그대로 두거나 되돌릴 수 있게 결제자 후보에 남긴다.
  const payerOptions = (trip?.participants ?? []).filter(
    (p) =>
      p.participantStatus === 'MEMBER' ||
      p.participantStatus === 'GUEST' ||
      p.tripMemberId === initial?.payerId,
  );
  const selectedPayer = payerOptions.find(
    (p) => p.tripMemberId === effectivePayerId,
  );

  function handleOpenParticipants() {
    // 입력 중에 시트를 열면 iOS가 시트를 닫은 뒤 그 입력란에 다시 포커스를 준다.
    Keyboard.dismiss();
    setPendingParticipants(selectedParticipants);
    setIsParticipantSheetOpen(true);
  }
  function handleConfirmParticipants() {
    setSelectedParticipants(pendingParticipants);
    setIsParticipantSheetOpen(false);
  }
  function handleToggleParticipant(id: string) {
    setPendingParticipants((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  }
  // 모두 선택된 상태면 모두 해제하고, 아니면 모두 선택한다.
  function handleToggleAllParticipants() {
    setPendingParticipants((current) =>
      participants.every((p) => current.includes(p.tripMemberId))
        ? []
        : participants.map((p) => p.tripMemberId),
    );
  }
  function handleOpenPayer() {
    Keyboard.dismiss();
    setPendingPayerId(effectivePayerId);
    setIsPayerSheetOpen(true);
  }
  function handleConfirmPayer() {
    if (pendingPayerId) setPayerId(pendingPayerId);
    setIsPayerSheetOpen(false);
  }
  function participantName(participant: Participant) {
    return `${formatParticipantNickname(participant)}${participant.memberId && participant.memberId === currentMemberId ? ' (나)' : ''}`;
  }
  return {
    currentMemberId,
    participants,
    payerOptions,
    selectedParticipants,
    pendingParticipants,
    effectivePayerId,
    selectedPayer,
    pendingPayerId,
    isParticipantSheetOpen,
    isPayerSheetOpen,
    handleOpenParticipants,
    handleConfirmParticipants,
    handleToggleParticipant,
    handleToggleAllParticipants,
    handleCloseParticipants: () => setIsParticipantSheetOpen(false),
    handleOpenPayer,
    handleConfirmPayer,
    handleSelectPayer: setPendingPayerId,
    handleClosePayer: () => setIsPayerSheetOpen(false),
    participantName,
  };
}

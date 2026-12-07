import { useState } from 'react';

import { useCurrentMemberId } from '@/features/expense/creation/hooks/useCurrentMemberId';
import type { Participant, TripDetail } from '@/features/trip/tripDetailSchema';

// TODO(EXP-FORM): expense/shared 컴포넌트로 등록 폼과 공통화
// 등록 훅(useExpenseParticipants)은 빈 선택으로 시작해서, 저장된 정산 대상자와 결제자로 시작하는 수정용 훅을 따로 둔다.
export function useExpenseEditParticipants(
  trip: TripDetail,
  initialParticipantIds: string[],
  initialPayerId: string,
) {
  const currentMemberId = useCurrentMemberId(trip);
  const [selectedParticipants, setSelectedParticipants] = useState(
    initialParticipantIds,
  );
  const [pendingParticipants, setPendingParticipants] = useState<string[]>([]);
  const [isParticipantSheetOpen, setIsParticipantSheetOpen] = useState(false);
  const [isPayerSheetOpen, setIsPayerSheetOpen] = useState(false);
  const [payerId, setPayerId] = useState(initialPayerId);
  const [pendingPayerId, setPendingPayerId] = useState<string | null>(null);
  // TODO(EXP-EDIT-LEFT): 나간·탈퇴 참여자가 이미 정산 대상이면 목록에 남겨 해제할 수 있게 한다.
  // 서버가 이 참여자를 그대로 둔 수정을 받아주는지는 스펙에 없어 확인이 필요하다.
  const participants = trip.participants.filter(
    (p) =>
      p.participantStatus === 'MEMBER' ||
      p.participantStatus === 'GUEST' ||
      initialParticipantIds.includes(p.tripMemberId),
  );
  const selectedPayer = participants.find((p) => p.tripMemberId === payerId);

  function handleOpenParticipants() {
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
  function handleOpenPayer() {
    setPendingPayerId(payerId);
    setIsPayerSheetOpen(true);
  }
  function handleConfirmPayer() {
    if (pendingPayerId) setPayerId(pendingPayerId);
    setIsPayerSheetOpen(false);
  }
  function participantName(participant: Participant) {
    return `${participant.tripNickname}${participant.memberId && participant.memberId === currentMemberId ? ' (나)' : ''}`;
  }
  return {
    currentMemberId,
    participants,
    selectedParticipants,
    pendingParticipants,
    payerId,
    selectedPayer,
    pendingPayerId,
    isParticipantSheetOpen,
    isPayerSheetOpen,
    handleOpenParticipants,
    handleConfirmParticipants,
    handleToggleParticipant,
    handleCloseParticipants: () => setIsParticipantSheetOpen(false),
    handleOpenPayer,
    handleConfirmPayer,
    handleSelectPayer: setPendingPayerId,
    handleClosePayer: () => setIsPayerSheetOpen(false),
    participantName,
  };
}

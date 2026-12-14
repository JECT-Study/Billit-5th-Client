import type { SettlementDetail } from '@/features/settlement/settlementSchema';
import { formatParticipantNickname } from '@/features/trip/detail/tripDetailDisplay';
import type { Participant } from '@/features/trip/tripDetailSchema';
import { parseApiError } from '@/lib/apiError';

export const SETTLEMENT_CANCEL_NOT_ALLOWED_MESSAGE =
  '이미 송금이 완료된 내역이 있어, 취소할 수 없어요';
export const SETTLEMENT_CANCELED_MESSAGE = '정산 1건이 취소되었어요.';
const SETTLEMENT_CANCEL_FAILED_MESSAGE =
  '정산을 취소하지 못했어요. 다시 시도해주세요.';
// 임시 문구(디자이너 확인 전): 서버 명세의 "일부 기록이 삭제됐다고 안내" 요구에 맞춘 문구다.
export const SETTLEMENT_DELETED_RECORDS_NOTICE =
  '탈퇴한 참여자의 기록이 일부 삭제된 정산이에요.';
const DELETED_PARTICIPANT_LABEL = '(삭제된 참여자)';

export function canCancelSettlement(
  detail: Pick<SettlementDetail, 'status' | 'transfers'>,
) {
  return (
    detail.status === 'IN_PROGRESS' &&
    detail.transfers.every((transfer) => transfer.receivedAt === null)
  );
}

export function getCancelSettlementErrorMessage(error: unknown) {
  const apiError = parseApiError(error);
  if (
    apiError?.status === 409 &&
    apiError.code === 'SETTLEMENT_CANCELLATION_NOT_ALLOWED'
  )
    return SETTLEMENT_CANCEL_NOT_ALLOWED_MESSAGE;
  return apiError?.message ?? SETTLEMENT_CANCEL_FAILED_MESSAGE;
}

export type SettlementParticipantKind = 'me' | 'member' | 'deleted';

export type SettlementParticipantItem = {
  tripMemberId: string;
  label: string;
  kind: SettlementParticipantKind;
};

export function getSettlementParticipants(
  tripMemberIds: string[],
  participants: Participant[],
  currentMemberId: string | null,
): SettlementParticipantItem[] {
  const participantById = new Map(
    participants.map((participant) => [participant.tripMemberId, participant]),
  );
  const items = tripMemberIds.map((tripMemberId): SettlementParticipantItem => {
    const participant = participantById.get(tripMemberId);
    if (!participant)
      return {
        tripMemberId,
        label: DELETED_PARTICIPANT_LABEL,
        kind: 'deleted',
      };
    const isMe =
      currentMemberId !== null && participant.memberId === currentMemberId;
    const nickname = formatParticipantNickname(participant);
    return isMe
      ? { tripMemberId, label: `${nickname} (나)`, kind: 'me' }
      : { tripMemberId, label: nickname, kind: 'member' };
  });
  return [
    ...items.filter((item) => item.kind === 'me'),
    ...items.filter((item) => item.kind !== 'me'),
  ];
}

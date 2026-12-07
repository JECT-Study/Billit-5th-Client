import type {
  Participant,
  ParticipantStatus,
} from '@/features/trip/tripDetailSchema';

// 탈퇴한 사용자는 서버가 '탈퇴한 사용자 N'을 닉네임으로 내려준다.
export function formatParticipantNickname(
  participant: Pick<Participant, 'tripNickname' | 'participantStatus'>,
) {
  if (participant.participantStatus === 'LEFT')
    return `${participant.tripNickname} (나간 사용자)`;
  return participant.tripNickname;
}

const STATUS_ORDER: Record<ParticipantStatus, number> = {
  MEMBER: 1,
  GUEST: 2,
  LEFT: 3,
  WITHDRAWN: 4,
};

function getParticipantOrder(participant: Participant) {
  if (participant.role === 'ADMIN') return 0;
  return STATUS_ORDER[participant.participantStatus];
}

export function sortTripParticipants(participants: readonly Participant[]) {
  return [...participants].sort(
    (a, b) => getParticipantOrder(a) - getParticipantOrder(b),
  );
}

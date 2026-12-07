import type {
  Participant,
  ParticipantStatus,
} from '@/features/trip/tripDetailSchema';

const LEFT_PARTICIPANT_LABEL = '나간 사용자';
const WITHDRAWN_PARTICIPANT_LABEL = '탈퇴한 사용자';

// 나간·탈퇴한 사용자는 닉네임 대신 상태 문구로 보여준다.
export function formatParticipantNickname(
  participant: Pick<Participant, 'tripNickname' | 'participantStatus'>,
) {
  if (participant.participantStatus === 'LEFT') return LEFT_PARTICIPANT_LABEL;
  if (participant.participantStatus === 'WITHDRAWN')
    return WITHDRAWN_PARTICIPANT_LABEL;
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

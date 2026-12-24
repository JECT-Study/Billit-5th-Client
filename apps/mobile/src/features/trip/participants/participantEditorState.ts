import type { Participant } from '@/features/trip/tripDetailSchema';

export function isUnchangedParticipantNickname(
  editing: Pick<Participant, 'tripNickname'> | 'new' | null,
  nickname: string,
) {
  return (
    editing !== null && editing !== 'new' && nickname === editing.tripNickname
  );
}

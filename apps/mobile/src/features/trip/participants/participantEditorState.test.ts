import { isUnchangedParticipantNickname } from './participantEditorState';

describe('참여자 닉네임 변경 여부', () => {
  it('기존 닉네임과 같을 때만 변경하지 않은 것으로 판단한다', () => {
    const participant = { tripNickname: '민지' };
    expect(isUnchangedParticipantNickname(participant, '민지')).toBe(true);
    expect(isUnchangedParticipantNickname(participant, '민서')).toBe(false);
    expect(isUnchangedParticipantNickname(participant, '')).toBe(false);
    expect(isUnchangedParticipantNickname('new', '')).toBe(false);
    expect(isUnchangedParticipantNickname(null, '')).toBe(false);
  });
});

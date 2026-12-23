import { createWithdrawalRequest } from './withdrawalForm';

describe('회원탈퇴 사유', () => {
  it('기타를 골라도 사유 목록만 보낸다', () => {
    expect(createWithdrawalRequest(['NO_FEATURE', 'ETC'])).toEqual({
      reasons: ['NO_FEATURE', 'ETC'],
    });
  });

  it('중복 사유를 제거한다', () => {
    expect(createWithdrawalRequest(['ETC', 'ETC'])).toEqual({
      reasons: ['ETC'],
    });
  });

  it('사유를 고르지 않으면 빈 목록을 보낸다', () => {
    expect(createWithdrawalRequest([])).toEqual({ reasons: [] });
  });
});

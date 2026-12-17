import {
  createWithdrawalRequest,
  selectWithdrawalReason,
} from './withdrawalForm';

describe('회원탈퇴 사유', () => {
  it('기타 입력 이벤트가 연속으로 발생해도 ETC를 중복 전송하지 않는다', () => {
    const first = selectWithdrawalReason([], 'ETC');
    const second = selectWithdrawalReason(first, 'ETC');

    expect(createWithdrawalRequest(second, '테스트')).toEqual({
      reasons: ['ETC'],
      otherReasonText: '테스트',
    });
  });

  it('기타를 선택하지 않으면 입력이 남아 있어도 기타 내용을 전송하지 않는다', () => {
    expect(createWithdrawalRequest(['NO_FEATURE'], '내용')).toEqual({
      reasons: ['NO_FEATURE'],
    });
  });

  it('중복 사유를 제거하고 공백만 입력한 기타 내용은 생략한다', () => {
    expect(createWithdrawalRequest(['ETC', 'ETC'], '  ')).toEqual({
      reasons: ['ETC'],
    });
  });
});

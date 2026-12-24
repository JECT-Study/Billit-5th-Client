import { meSchema } from '@/features/settings/meSchema';

const me = {
  memberId: 'member-1',
  nickname: '민지',
  profileImageUrl: 'https://cdn.example.com/profile.png',
  socialProvider: 'KAKAO',
};

describe('meSchema', () => {
  it('내 프로필을 파싱한다', () => {
    expect(meSchema.parse(me)).toEqual(me);
  });

  it('프로필 이미지가 없으면 null을 받는다', () => {
    expect(meSchema.parse({ ...me, profileImageUrl: null })).toMatchObject({
      profileImageUrl: null,
    });
  });

  it('알 수 없는 로그인 수단은 거절한다', () => {
    expect(meSchema.safeParse({ ...me, socialProvider: 'NAVER' }).success).toBe(
      false,
    );
  });
});

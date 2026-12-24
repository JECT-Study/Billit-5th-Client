import { redirectNativePath } from '@/features/auth/services/redirectNativePath';

describe('redirectNativePath', () => {
  it('ignores Kakao login callbacks while the app is open', () => {
    expect(
      redirectNativePath('kakaoabc://oauth?code=test', false, 'abc'),
    ).toBeNull();
  });

  it('starts at the root for a Kakao callback that launches the app', () => {
    expect(redirectNativePath('kakaoabc://oauth?code=test', true, 'abc')).toBe(
      '/',
    );
  });

  it.each([
    '/trips',
    'billit://trips',
    'kakaoabc://oauth-other',
    'kakaoxyz://oauth',
  ])('preserves other paths: %s', (path) => {
    expect(redirectNativePath(path, false, 'abc')).toBe(path);
  });

  it('does not filter URLs without a configured app key', () => {
    expect(redirectNativePath('kakaoabc://oauth', false, '')).toBe(
      'kakaoabc://oauth',
    );
  });
});

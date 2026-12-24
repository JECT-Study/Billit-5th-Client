import { getPrivacyPolicyUrl, getTermsUrl } from '@/lib/webUrl';

const originalWebUrl = process.env.EXPO_PUBLIC_WEB_URL;

afterEach(() => {
  process.env.EXPO_PUBLIC_WEB_URL = originalWebUrl;
});

it('웹 기본 주소에 개인정보 처리방침 경로를 붙인다', () => {
  process.env.EXPO_PUBLIC_WEB_URL = 'https://billit.kr/';

  expect(getPrivacyPolicyUrl()).toBe('https://billit.kr/terms/privacy');
});

it('웹 기본 주소가 없으면 null을 돌려준다', () => {
  delete process.env.EXPO_PUBLIC_WEB_URL;
  expect(getPrivacyPolicyUrl()).toBeNull();

  process.env.EXPO_PUBLIC_WEB_URL = ' ';
  expect(getPrivacyPolicyUrl()).toBeNull();
});

it('약관 종류 경로를 붙인다', () => {
  process.env.EXPO_PUBLIC_WEB_URL = 'https://billit.kr';

  expect(getTermsUrl('ocr')).toBe('https://billit.kr/terms/ocr');
});

import { getTermsKind } from '@/features/auth/termsKind';

const BASE_URL = 'https://billit.kr/terms';

it.each(['terms', 'ocr', 'usage_analytics', 'error_analytics'])(
  '주소에서 %s 종류를 읽는다',
  (kind) => {
    expect(getTermsKind(`${BASE_URL}/${kind}/v1`)).toBe(kind);
    expect(getTermsKind(` ${BASE_URL}/${kind}/v12/ `)).toBe(kind);
    expect(getTermsKind(`${BASE_URL}/${kind}/test-v1`)).toBe(kind);
  },
);

it('모르는 종류면 null을 돌려준다', () => {
  expect(getTermsKind(`${BASE_URL}/marketing/v1`)).toBeNull();
  expect(getTermsKind(`${BASE_URL}/overseas-transfer/v1`)).toBeNull();
});

it.each([
  '',
  'ocr',
  'terms/ocr/v1',
  'https://',
  'https://billit.kr',
  'https://ocr/v1',
  `${BASE_URL}/ocr`,
  `${BASE_URL}/ocr/v1/collection`,
  `${BASE_URL}/ocr/test`,
  `${BASE_URL}/ocr/beta-v1`,
  'javascript:alert(1)/ocr/v1',
])('잘못된 주소 %p는 null을 돌려준다', (url) => {
  expect(getTermsKind(url)).toBeNull();
});

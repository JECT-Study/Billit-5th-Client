const TERMS_KINDS = [
  'terms',
  'ocr',
  'usage_analytics',
  'error_analytics',
] as const;

export type TermsKind = (typeof TERMS_KINDS)[number];

// {기본 주소}/{종류}/{버전}. 버전까지 확인하지 않으면 /terms/ocr을 terms 종류로 읽는다.
// TODO: 개발 DB 약관 버전이 v1로 정리되면 test- 접두어 허용을 없앤다.
const CONTENT_URL_PATTERN =
  /^https?:\/\/[^/?#\s]+(?:\/[^/?#\s]+)*\/([^/?#\s]+)\/(?:test-)?v\d[\w.-]*\/?$/;

// 서버가 약관 종류를 따로 주지 않아 주소에서 읽는다. 모르는 종류면 null.
export function getTermsKind(contentUrl: string): TermsKind | null {
  const kind = CONTENT_URL_PATTERN.exec(contentUrl.trim())?.[1];
  return TERMS_KINDS.find((item) => item === kind) ?? null;
}

// 처리방침은 가입 약관 목록에 없어서, 같은 웹을 쓰도록 약관 주소의 {종류}/{버전}을 privacy로 바꾼다.
export function toPrivacyPolicyUrl(contentUrl: string): string | null {
  if (!getTermsKind(contentUrl)) return null;
  return contentUrl.trim().replace(/\/[^/]+\/[^/]+\/?$/, '/privacy');
}

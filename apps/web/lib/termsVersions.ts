// 개정하면 새 버전 파일을 추가한 뒤, 서버 DB의 시행 버전과 함께 바꾼다.
export const CURRENT_TERMS_VERSIONS = {
  terms: 'v1',
  privacy: 'v1',
  ocr: 'v1',
  usage_analytics: 'v1',
  error_analytics: 'v1',
} as const;

export type TermsKind = keyof typeof CURRENT_TERMS_VERSIONS;

// 수집·이용과 국외 이전 문서가 나뉜 종류
export const SPLIT_TERMS_TITLES: Partial<Record<TermsKind, string>> = {
  usage_analytics: '앱 이용 통계 분석',
  error_analytics: '앱 오류 분석',
};

export const SPLIT_TERMS_DOCUMENTS = ['collection', 'overseas-transfer'];

export function getTermsRedirects() {
  return Object.entries(CURRENT_TERMS_VERSIONS).flatMap(([kind, version]) => {
    const documents =
      kind in SPLIT_TERMS_TITLES ? ['', ...SPLIT_TERMS_DOCUMENTS] : [''];
    return documents.map((document) => {
      const suffix = document && `/${document}`;
      return {
        source: `/terms/${kind}${suffix}`,
        destination: `/terms/${kind}/${version}${suffix}`,
        permanent: false,
      };
    });
  });
}

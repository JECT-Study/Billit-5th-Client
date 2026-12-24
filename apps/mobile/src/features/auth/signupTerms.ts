import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import { getTermsKind } from '@/features/auth/termsKind';

export type AnalyticsKind = 'usage_analytics' | 'error_analytics';

export type AnalyticsTerms = RegistrationTerms & { kind: AnalyticsKind };

export type SignupTermsGroups = {
  service: RegistrationTerms | null;
  receipt: RegistrationTerms | null;
  analytics: AnalyticsTerms[];
  // 앱이 모르는 약관. 새 필수 약관이 생겨도 가입할 수 있도록 서버 제목으로 보여준다.
  otherRequired: RegistrationTerms[];
  otherOptional: RegistrationTerms[];
};

const ANALYTICS_KINDS: readonly AnalyticsKind[] = [
  'usage_analytics',
  'error_analytics',
];

export function groupSignupTerms(
  terms: readonly RegistrationTerms[],
): SignupTermsGroups {
  const service = terms.find(
    (item) => getTermsKind(item.contentUrl) === 'terms',
  );
  const receipt = terms.find((item) => getTermsKind(item.contentUrl) === 'ocr');
  const analytics = ANALYTICS_KINDS.flatMap((kind) => {
    const item = terms.find(
      ({ contentUrl, isRequired }) =>
        !isRequired && getTermsKind(contentUrl) === kind,
    );
    return item ? [{ ...item, kind }] : [];
  });
  const knownIds = new Set(
    [service, receipt, ...analytics].map((item) => item?.termsId),
  );
  const others = terms.filter((item) => !knownIds.has(item.termsId));

  return {
    service: service ?? null,
    receipt: receipt ?? null,
    analytics,
    otherRequired: others.filter((item) => item.isRequired),
    otherOptional: others.filter((item) => !item.isRequired),
  };
}

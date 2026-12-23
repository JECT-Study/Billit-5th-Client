import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import type { SignupFormValues } from '@/features/auth/signupForm';
import {
  groupSignupTerms,
  type AnalyticsTerms,
} from '@/features/auth/signupTerms';

export type AnalyticsConsent = {
  isCollectionAgreed: boolean;
  isOverseasTransferAgreed: boolean;
};

// 약관이 개정되면 termsId가 바뀌어 이전 동의가 이어지지 않도록 종류가 아닌 termsId로 저장한다.
export type AnalyticsConsents = Record<string, AnalyticsConsent>;

export type SignupDraft = {
  isAgeEligible: boolean;
  agreements: Record<string, boolean>;
  analyticsConsents: AnalyticsConsents;
};

export const initialSignupDraft: SignupDraft = {
  isAgeEligible: false,
  agreements: {},
  analyticsConsents: {},
};

export function getAnalyticsConsent(
  consents: AnalyticsConsents,
  termsId: string,
): AnalyticsConsent {
  return (
    consents[termsId] ?? {
      isCollectionAgreed: false,
      isOverseasTransferAgreed: false,
    }
  );
}

export function isAnalyticsAgreed(
  consents: AnalyticsConsents,
  termsId: string,
) {
  const consent = getAnalyticsConsent(consents, termsId);
  return consent.isCollectionAgreed && consent.isOverseasTransferAgreed;
}

function toAnalyticsConsents(
  terms: readonly AnalyticsTerms[],
  isAgreed: boolean,
): AnalyticsConsents {
  return Object.fromEntries(
    terms.map(({ termsId }) => [
      termsId,
      { isCollectionAgreed: isAgreed, isOverseasTransferAgreed: isAgreed },
    ]),
  );
}

export function toSignupFormValues(
  draft: SignupDraft,
  terms: readonly RegistrationTerms[],
): Omit<SignupFormValues, 'isAgeEligible'> & { isAgeEligible: boolean } {
  const analyticsIds = groupSignupTerms(terms).analytics.map(
    ({ termsId }) => termsId,
  );
  return {
    isAgeEligible: draft.isAgeEligible,
    agreements: Object.fromEntries(
      terms.map(({ termsId }) => [
        termsId,
        analyticsIds.includes(termsId)
          ? isAnalyticsAgreed(draft.analyticsConsents, termsId)
          : draft.agreements[termsId] === true,
      ]),
    ),
  };
}

export function isAllAgreed(
  draft: SignupDraft,
  terms: readonly RegistrationTerms[],
) {
  const { isAgeEligible, agreements } = toSignupFormValues(draft, terms);
  return isAgeEligible && Object.values(agreements).every(Boolean);
}

export function isRequiredAgreed(
  draft: SignupDraft,
  terms: readonly RegistrationTerms[],
) {
  const { isAgeEligible, agreements } = toSignupFormValues(draft, terms);
  return (
    isAgeEligible &&
    terms.every(({ isRequired, termsId }) => !isRequired || agreements[termsId])
  );
}

export function toggleAll(
  draft: SignupDraft,
  terms: readonly RegistrationTerms[],
): SignupDraft {
  const isAgreed = !isAllAgreed(draft, terms);
  return {
    isAgeEligible: isAgreed,
    agreements: Object.fromEntries(
      terms.map(({ termsId }) => [termsId, isAgreed]),
    ),
    analyticsConsents: toAnalyticsConsents(
      groupSignupTerms(terms).analytics,
      isAgreed,
    ),
  };
}

// 하나만 켜져 있을 때 누르면 둘 다 켠다.
export function toggleAnalyticsService(
  draft: SignupDraft,
  termsId: string,
): SignupDraft {
  const isAgreed = !isAnalyticsAgreed(draft.analyticsConsents, termsId);
  return {
    ...draft,
    analyticsConsents: {
      ...draft.analyticsConsents,
      [termsId]: {
        isCollectionAgreed: isAgreed,
        isOverseasTransferAgreed: isAgreed,
      },
    },
  };
}

export function toggleAnalyticsConsent(
  draft: SignupDraft,
  termsId: string,
  field: keyof AnalyticsConsent,
): SignupDraft {
  const consent = getAnalyticsConsent(draft.analyticsConsents, termsId);
  return {
    ...draft,
    analyticsConsents: {
      ...draft.analyticsConsents,
      [termsId]: { ...consent, [field]: !consent[field] },
    },
  };
}

export function resetAgreements(draft: SignupDraft): SignupDraft {
  return { ...initialSignupDraft, isAgeEligible: draft.isAgeEligible };
}

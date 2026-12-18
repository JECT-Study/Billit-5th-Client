import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import {
  initialSignupDraft,
  isAllAgreed,
  isAnyAnalyticsAgreed,
  isRequiredAgreed,
  resetAgreements,
  toggleAll,
  toggleAnalytics,
  toSignupFormValues,
  type SignupDraft,
} from '@/features/auth/signupDraft';
import { groupSignupTerms } from '@/features/auth/signupTerms';

function term(
  termsId: string,
  kind: string,
  isRequired = false,
): RegistrationTerms {
  return {
    termsId,
    title: `${kind} 제목`,
    isRequired,
    contentUrl: `https://billit.kr/terms/${kind}/v1`,
  };
}

const service = term('1', 'terms', true);
const receipt = term('2', 'ocr');
const usage = term('3', 'usage_analytics');
const error = term('4', 'error_analytics');
const terms = [error, receipt, usage, service];
const { analytics } = groupSignupTerms(terms);

const both = { isCollectionAgreed: true, isOverseasTransferAgreed: true };
const collectionOnly = {
  isCollectionAgreed: true,
  isOverseasTransferAgreed: false,
};

function withAnalytics(
  analyticsConsents: SignupDraft['analyticsConsents'],
): SignupDraft {
  return { ...initialSignupDraft, analyticsConsents };
}

describe('groupSignupTerms', () => {
  it('응답 순서와 관계없이 주소로 나눈다', () => {
    expect(groupSignupTerms(terms)).toEqual({
      service,
      receipt,
      analytics: [
        { ...usage, kind: 'usage_analytics' },
        { ...error, kind: 'error_analytics' },
      ],
      otherRequired: [],
      otherOptional: [],
    });
  });

  it('모르는 약관을 필수와 선택으로 나눠 남긴다', () => {
    const newRequired = term('5', 'location', true);
    const newOptional = { ...term('6', 'x'), contentUrl: '' };

    expect(
      groupSignupTerms([newOptional, newRequired, ...terms]),
    ).toMatchObject({
      otherRequired: [newRequired],
      otherOptional: [newOptional],
    });
  });

  it('통계와 오류 중 내려온 서비스만 담는다', () => {
    expect(groupSignupTerms([service, error]).analytics).toEqual([
      { ...error, kind: 'error_analytics' },
    ]);
  });
});

describe('전체 선택', () => {
  it('처음에는 아무것도 선택하지 않은 상태다', () => {
    expect(isAllAgreed(initialSignupDraft, terms)).toBe(false);
    expect(toSignupFormValues(initialSignupDraft, terms)).toEqual({
      isAgeEligible: false,
      agreements: { 1: false, 2: false, 3: false, 4: false },
    });
  });

  it('상세 항목까지 모두 선택하고, 다시 누르면 모두 해제한다', () => {
    const checked = toggleAll(initialSignupDraft, terms);
    expect(isAllAgreed(checked, terms)).toBe(true);
    expect(checked.analyticsConsents).toEqual({ 3: both, 4: both });

    const unchecked = toggleAll(checked, terms);
    expect(isAllAgreed(unchecked, terms)).toBe(false);
    expect(isAnyAnalyticsAgreed(unchecked, analytics)).toBe(false);
  });

  it('상세 항목이 하나라도 빠지면 체크하지 않는다', () => {
    const checked = toggleAll(initialSignupDraft, terms);

    expect(
      isAllAgreed(
        {
          ...checked,
          analyticsConsents: { 3: both, 4: collectionOnly },
        },
        terms,
      ),
    ).toBe(false);
  });
});

describe('통계와 오류 묶음', () => {
  it('두 항목을 모두 선택한 서비스가 하나라도 있으면 체크한다', () => {
    expect(isAnyAnalyticsAgreed(withAnalytics({ 3: both }), analytics)).toBe(
      true,
    );
    expect(
      isAnyAnalyticsAgreed(
        withAnalytics({ 3: collectionOnly, 4: collectionOnly }),
        analytics,
      ),
    ).toBe(false);
  });

  it('꺼져 있으면 모두 선택하고, 켜져 있으면 모두 해제한다', () => {
    const checked = toggleAnalytics(
      withAnalytics({ 3: collectionOnly }),
      analytics,
    );
    expect(checked.analyticsConsents).toEqual({ 3: both, 4: both });

    const unchecked = toggleAnalytics(withAnalytics({ 4: both }), analytics);
    expect(toSignupFormValues(unchecked, terms).agreements).toMatchObject({
      3: false,
      4: false,
    });
  });
});

describe('제출 값', () => {
  it('두 항목을 모두 선택한 서비스만 동의로 보낸다', () => {
    expect(
      toSignupFormValues(withAnalytics({ 3: both, 4: collectionOnly }), terms)
        .agreements,
    ).toEqual({ 1: false, 2: false, 3: true, 4: false });
  });

  it('선택 동의를 모두 거부해도 필수만 동의하면 가입할 수 있다', () => {
    const draft = {
      ...initialSignupDraft,
      isAgeEligible: true,
      agreements: { 1: true },
    };

    expect(isRequiredAgreed(draft, terms)).toBe(true);
    expect(
      isRequiredAgreed(draft, [...terms, term('5', 'location', true)]),
    ).toBe(false);
  });

  it('약관이 개정돼 termsId가 바뀌면 이전 동의를 이어 쓰지 않는다', () => {
    const checked = toggleAll(initialSignupDraft, terms);
    const revised = [service, receipt, { ...usage, termsId: '30' }, error];

    expect(toSignupFormValues(checked, revised).agreements).toMatchObject({
      30: false,
      4: true,
    });
  });

  it('약관 동의를 초기화하면 상세 항목도 지우고 나이 확인은 남긴다', () => {
    expect(resetAgreements(toggleAll(initialSignupDraft, terms))).toEqual({
      isAgeEligible: true,
      agreements: {},
      analyticsConsents: {},
    });
  });
});

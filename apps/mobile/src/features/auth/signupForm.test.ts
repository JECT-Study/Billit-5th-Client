import { Platform } from 'react-native';

import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import {
  createSignupFormSchema,
  toCompleteRegistrationRequest,
  type SignupFormValues,
} from '@/features/auth/signupForm';

const mockExpoConfig: { current: { version: string } | null } = {
  current: { version: '1.0.0' },
};

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return mockExpoConfig.current;
    },
  },
}));

const requiredTermsId = 'required-terms';
const schema = createSignupFormSchema([requiredTermsId]);

const terms: RegistrationTerms[] = [
  {
    termsId: requiredTermsId,
    title: '개인정보 수집 및 이용 동의',
    isRequired: true,
    contentUrl: 'https://example.com/terms/privacy',
  },
  {
    termsId: 'optional-terms',
    title: '마케팅 정보 수신 동의',
    isRequired: false,
    contentUrl: 'https://example.com/terms/marketing',
  },
];

function setPlatform(os: typeof Platform.OS) {
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    get: () => os,
  });
}

function setAppVersion(version: string | null) {
  mockExpoConfig.current = version === null ? null : { version };
}

function signupForm(
  overrides: Partial<SignupFormValues> = {},
): SignupFormValues {
  return {
    isAgeEligible: true,
    agreements: {
      [requiredTermsId]: true,
      'optional-terms': false,
    },
    ...overrides,
  };
}

describe('createSignupFormSchema', () => {
  it('필수 약관에 동의하지 않으면 통과하지 않는다', () => {
    const result = schema.safeParse(
      signupForm({
        agreements: { [requiredTermsId]: false },
      }),
    );

    expect(result.success).toBe(false);
  });

  it('만 18세를 확인하지 않으면 통과하지 않는다', () => {
    const result = schema.safeParse({
      ...signupForm(),
      isAgeEligible: false,
    });

    expect(result.success).toBe(false);
  });
});

describe('toCompleteRegistrationRequest', () => {
  beforeEach(() => {
    setPlatform('ios');
    setAppVersion('1.0.0');
  });

  it('닉네임과 survey는 요청에 넣지 않고 선택 약관은 미동의로 보낸다', () => {
    const request = toCompleteRegistrationRequest(signupForm(), terms);

    expect(request).not.toHaveProperty('nickname');
    expect(request).not.toHaveProperty('survey');
    expect(request.platform).toBe('IOS');
    expect(request.appVersion).toBe('1.0.0');
    expect(request.isAgeEligible).toBe(true);
    expect(request.agreements).toEqual([
      { termsId: requiredTermsId, isAgreed: true },
      { termsId: 'optional-terms', isAgreed: false },
    ]);
  });

  it('ios와 android를 IOS와 ANDROID로 보낸다', () => {
    setPlatform('ios');
    expect(toCompleteRegistrationRequest(signupForm(), terms).platform).toBe(
      'IOS',
    );

    setPlatform('android');
    expect(toCompleteRegistrationRequest(signupForm(), terms).platform).toBe(
      'ANDROID',
    );
  });
});

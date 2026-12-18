import { router } from 'expo-router';
import { BackHandler, Platform } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import type { RegistrationTerms } from '@/features/auth/registrationInfoSchema';
import { SignupScreen } from '@/features/auth/screens/SignupScreen';
import { openTermsContent } from '@/features/auth/services/openTermsContent';

// 첫 렌더링에서 모듈을 불러오므로 CI처럼 느린 환경에서는 기본 5초를 넘길 수 있다.
jest.setTimeout(20_000);

const mockMutateAsync = jest.fn();
const mockRefetch = jest.fn();
const mockQuery: { data?: { terms: RegistrationTerms[] }; isError: boolean } = {
  isError: false,
};

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@/features/auth/hooks/useRegistrationQuery', () => ({
  useRegistrationQuery: () => ({ ...mockQuery, refetch: mockRefetch }),
}));
jest.mock('@/features/auth/hooks/useCompleteRegistrationMutation', () => ({
  useCompleteRegistrationMutation: () => ({
    isPending: false,
    mutateAsync: mockMutateAsync,
  }),
}));
jest.mock('@/features/auth/services/authStorage', () => ({
  getRegistrationToken: jest.fn(async () => 'registration-token'),
}));
jest.mock('@/features/auth/services/clearRegistrationSession', () => ({
  clearRegistrationSession: jest.fn(),
}));
jest.mock('@/features/auth/services/openTermsContent', () => ({
  ...jest.requireActual('@/features/auth/services/openTermsContent'),
  openTermsContent: jest.fn(async () => undefined),
}));
jest.mock('@/lib/clientInfo', () => ({
  getClientInfo: () => ({ platform: 'IOS', appVersion: '1.0.0' }),
}));

const BASE_URL = 'https://billit.kr/terms';

function term(
  termsId: string,
  kind: string,
  isRequired = false,
): RegistrationTerms {
  return {
    termsId,
    title: `${kind} 서버 제목`,
    isRequired,
    contentUrl: `${BASE_URL}/${kind}/v1`,
  };
}

const allTerms = [
  term('1', 'terms', true),
  term('2', 'ocr'),
  term('3', 'usage_analytics'),
  term('4', 'error_analytics'),
];

const ALL = '전체 선택';
const SERVICE = '서비스 이용약관 동의, 필수';
const AGE = '만 18세 이상입니다., 필수';
const ANALYTICS = '앱 이용 통계 및 오류 분석 동의, 선택';
const RECEIPT = '영수증 자동 입력 국외 이전 동의, 선택';

const originalOs = Platform.OS;
const originalWebUrl = process.env.EXPO_PUBLIC_WEB_URL;
let screen: ReactTestRenderer;
let pressHardwareBack: (() => void) | undefined;

function findByLabel(label: string) {
  return screen.root.find(
    (node) =>
      node.props.accessibilityLabel === label &&
      typeof node.props.onPress === 'function',
  );
}

function getCheckboxes() {
  return screen.root
    .findAll(
      (node) =>
        node.props.accessibilityRole === 'checkbox' &&
        typeof node.props.onPress === 'function',
    )
    .map((node) => node.props.accessibilityLabel as string);
}

function isChecked(label: string) {
  return findByLabel(label).props.accessibilityState.checked as boolean;
}

async function press(label: string) {
  await act(async () => {
    await findByLabel(label).props.onPress();
  });
}

async function pressButton(label: string) {
  await act(async () => {
    await screen.root
      .find((node) => node.props.label === label && node.props.onPress)
      .props.onPress();
  });
}

function getText() {
  return JSON.stringify(screen.toJSON());
}

async function renderScreen(terms = allTerms) {
  mockQuery.data = { terms };
  await act(async () => {
    screen = create(<SignupScreen />);
  });
}

function getAgreements() {
  const request = mockMutateAsync.mock.lastCall?.[0];
  return Object.fromEntries(
    request.agreements.map((item: { termsId: string; isAgreed: boolean }) => [
      item.termsId,
      item.isAgreed,
    ]),
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  mockMutateAsync.mockReset().mockResolvedValue(undefined);
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    get: () => 'android',
  });
  jest
    .spyOn(BackHandler, 'addEventListener')
    .mockImplementation((_event, handler) => {
      pressHardwareBack = () => void handler({} as never);
      return { remove: jest.fn() };
    });
});

afterEach(async () => {
  await act(async () => screen.unmount());
  Object.defineProperty(Platform, 'OS', {
    configurable: true,
    get: () => originalOs,
  });
  process.env.EXPO_PUBLIC_WEB_URL = originalWebUrl;
});

describe('동의 목록', () => {
  it('정해진 순서로 보여주고 모두 선택하지 않은 상태로 시작한다', async () => {
    await renderScreen();

    const labels = getCheckboxes();
    expect(labels).toEqual([ALL, SERVICE, AGE, ANALYTICS, RECEIPT]);
    labels.forEach((label) => expect(isChecked(label)).toBe(false));
  });

  it('모르는 약관은 서버 제목으로 필수와 선택 끝에 보여준다', async () => {
    await renderScreen([
      term('5', 'marketing'),
      term('6', 'location', true),
      ...allTerms,
    ]);

    expect(getCheckboxes()).toEqual([
      ALL,
      SERVICE,
      AGE,
      'location 서버 제목, 필수',
      ANALYTICS,
      RECEIPT,
      'marketing 서버 제목, 선택',
    ]);
  });

  it('통계와 오류 중 하나만 내려오면 그 서비스 이름만 보여준다', async () => {
    await renderScreen([allTerms[0], allTerms[3]]);

    expect(getCheckboxes()).toEqual([
      ALL,
      SERVICE,
      AGE,
      '앱 오류 분석 동의, 선택',
    ]);
  });

  it('전체 선택과 묶음 체크박스가 서로 맞춰 바뀐다', async () => {
    await renderScreen();

    await press(ALL);
    getCheckboxes().forEach((label) => expect(isChecked(label)).toBe(true));

    await press(ANALYTICS);
    expect(isChecked(ANALYTICS)).toBe(false);
    expect(isChecked(ALL)).toBe(false);

    await press(ANALYTICS);
    expect(isChecked(ALL)).toBe(true);
  });

  it('화살표마다 맞는 문서를 연다', async () => {
    await renderScreen();

    await press('서비스 이용약관 동의 내용 보기');
    await press('만 18세 이상입니다. 내용 보기');
    await press('영수증 자동 입력 국외 이전 동의 내용 보기');

    expect(jest.mocked(openTermsContent).mock.calls).toEqual([
      [`${BASE_URL}/terms/v1`],
      [`${BASE_URL}/terms/v1`],
      [`${BASE_URL}/ocr/v1`],
    ]);
  });
});

describe('통계와 오류 상세 화면', () => {
  const OPEN = '앱 이용 통계 및 오류 분석 동의 내용 보기';
  const USAGE_COLLECTION = '앱 이용 통계 분석 개인정보 수집·이용 동의';
  const USAGE_TRANSFER = '앱 이용 통계 분석 개인정보 국외 이전 동의';
  const ERROR_COLLECTION = '앱 오류 분석 개인정보 수집·이용 동의';
  const ERROR_TRANSFER = '앱 오류 분석 개인정보 국외 이전 동의';

  function pressConsent(label: string) {
    return press(`${label}, 선택`);
  }

  it('서비스마다 두 항목을 보여주고 각 문서를 연다', async () => {
    await renderScreen();
    await press(OPEN);

    const labels = [
      USAGE_COLLECTION,
      USAGE_TRANSFER,
      ERROR_COLLECTION,
      ERROR_TRANSFER,
    ];
    expect(getCheckboxes()).toEqual(labels.map((label) => `${label}, 선택`));
    for (const label of labels) await press(`${label} 내용 보기`);

    expect(jest.mocked(openTermsContent).mock.calls).toEqual([
      [`${BASE_URL}/usage_analytics/v1/collection`],
      [`${BASE_URL}/usage_analytics/v1/overseas-transfer`],
      [`${BASE_URL}/error_analytics/v1/collection`],
      [`${BASE_URL}/error_analytics/v1/overseas-transfer`],
    ]);
  });

  it('내려온 서비스만 보여준다', async () => {
    await renderScreen([allTerms[0], allTerms[2]]);
    await press('앱 이용 통계 분석 동의 내용 보기');

    expect(getCheckboxes()).toEqual([
      `${USAGE_COLLECTION}, 선택`,
      `${USAGE_TRANSFER}, 선택`,
    ]);
  });

  it('저장하면 가입 화면에 반영하고, 두 항목을 모두 선택한 서비스만 동의로 보낸다', async () => {
    await renderScreen();
    await press(SERVICE);
    await press(AGE);
    await press(OPEN);
    await pressConsent(ERROR_COLLECTION);
    await pressConsent(ERROR_TRANSFER);
    await pressConsent(USAGE_COLLECTION);
    await pressButton('저장하기');

    expect(isChecked(SERVICE)).toBe(true);
    expect(isChecked(ANALYTICS)).toBe(true);
    expect(isChecked(ALL)).toBe(false);

    await pressButton('동의하고 회원가입 완료하기');
    expect(getAgreements()).toEqual({ 1: true, 2: false, 3: false, 4: true });
  });

  it('한 항목씩만 저장하면 동의로 표시하지 않지만 선택은 남는다', async () => {
    await renderScreen();
    await press(OPEN);
    await pressConsent(USAGE_COLLECTION);
    await pressButton('저장하기');
    expect(isChecked(ANALYTICS)).toBe(false);

    await press(OPEN);
    expect(isChecked(`${USAGE_COLLECTION}, 선택`)).toBe(true);
    expect(isChecked(`${USAGE_TRANSFER}, 선택`)).toBe(false);
  });

  it.each([
    ['헤더', () => press('뒤로 가기')],
    ['Android', () => act(async () => pressHardwareBack?.())],
  ])(
    '%s 뒤로 가기는 변경을 버리고 가입 화면으로 돌아간다',
    async (_name, goBack) => {
      await renderScreen();
      await press(SERVICE);
      await press(OPEN);
      await pressConsent(USAGE_COLLECTION);
      await pressConsent(USAGE_TRANSFER);
      await goBack();

      expect(router.replace).not.toHaveBeenCalled();
      expect(isChecked(SERVICE)).toBe(true);
      expect(isChecked(ANALYTICS)).toBe(false);

      await press(OPEN);
      expect(isChecked(`${USAGE_COLLECTION}, 선택`)).toBe(false);
    },
  );

  it('약관이 개정되면 상세 항목 4개도 초기화한다', async () => {
    await renderScreen();
    await press(ALL);
    mockMutateAsync.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { code: 'COMMON_INVALID_REQUEST' } },
    });
    mockRefetch.mockResolvedValue({ data: mockQuery.data, error: null });
    await pressButton('동의하고 회원가입 완료하기');

    await press(OPEN);
    const labels = getCheckboxes();
    expect(labels).toHaveLength(4);
    labels.forEach((label) => expect(isChecked(label)).toBe(false));
  });
});

describe('개인정보 처리방침', () => {
  async function pressPrivacyPolicy() {
    await act(async () => {
      await screen.root
        .findAll(
          (node) =>
            node.props.accessibilityRole === 'button' &&
            typeof node.props.onPress === 'function' &&
            !node.props.accessibilityLabel &&
            node.findAll((child) =>
              String(child.props.children).includes('개인정보 처리방침'),
            ).length > 0,
        )
        .at(-1)
        ?.props.onPress();
    });
  }

  it('웹 기본 주소의 처리방침을 연다', async () => {
    process.env.EXPO_PUBLIC_WEB_URL = 'https://billit.kr';
    await renderScreen();

    await pressPrivacyPolicy();

    expect(openTermsContent).toHaveBeenCalledWith(
      'https://billit.kr/terms/privacy',
    );
    expect(getText()).not.toContain('Google AI');
  });

  it('웹 기본 주소가 없으면 준비 중이라고 알린다', async () => {
    delete process.env.EXPO_PUBLIC_WEB_URL;
    await renderScreen();

    await pressPrivacyPolicy();

    expect(openTermsContent).not.toHaveBeenCalled();
    expect(getText()).toContain('안내 내용을 준비하고 있어요.');
  });
});

describe('제출', () => {
  it('선택 동의를 모두 거부해도 가입한다', async () => {
    await renderScreen();
    await press(SERVICE);
    await press(AGE);

    await pressButton('동의하고 회원가입 완료하기');

    expect(getAgreements()).toEqual({ 1: true, 2: false, 3: false, 4: false });
    expect(router.replace).toHaveBeenCalledWith('/onboarding');
  });

  it('필수 약관에 동의하지 않으면 보내지 않는다', async () => {
    await renderScreen();
    await press(AGE);

    await pressButton('회원가입 완료하기');

    expect(mockMutateAsync).not.toHaveBeenCalled();
    expect(getText()).toContain('필수 약관에 동의해주세요.');
  });

  it('약관이 개정되면 약관 동의를 모두 초기화하고 나이 확인은 남긴다', async () => {
    await renderScreen();
    await press(ALL);
    mockMutateAsync.mockRejectedValue({
      isAxiosError: true,
      response: { status: 400, data: { code: 'COMMON_INVALID_REQUEST' } },
    });
    mockRefetch.mockResolvedValue({ data: mockQuery.data, error: null });

    await pressButton('동의하고 회원가입 완료하기');

    expect(
      [ALL, SERVICE, ANALYTICS, RECEIPT].map((label) => isChecked(label)),
    ).toEqual([false, false, false, false]);
    expect(isChecked(AGE)).toBe(true);
    expect(router.replace).not.toHaveBeenCalled();
  });
});

it('가입 화면에서 뒤로 가면 로그인 화면으로 나간다', async () => {
  await renderScreen();

  await act(async () => {
    pressHardwareBack?.();
  });

  expect(router.replace).toHaveBeenCalledWith('/login');
});

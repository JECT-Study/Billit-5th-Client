import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { openTermsContent } from '@/features/auth/services/openTermsContent';
import { SupportMailSection } from '@/features/settings/components/SupportMailSection';

jest.mock('@/features/auth/services/openTermsContent', () => ({
  ...jest.requireActual('@/features/auth/services/openTermsContent'),
  openTermsContent: jest.fn(async () => undefined),
}));

jest.mock('@/features/settings/supportMail', () => ({
  SUPPORT_EMAIL: 'support@billit.kr',
  openSupportMail: jest.fn(async () => true),
  copySupportEmail: jest.fn(async () => true),
}));

const originalWebUrl = process.env.EXPO_PUBLIC_WEB_URL;
const handleShowToast = jest.fn();
let section: ReactTestRenderer;

async function renderSection() {
  await act(async () => {
    section = create(<SupportMailSection onShowToast={handleShowToast} />);
  });
}

function getMenuLabels() {
  return section.root
    .findAll(
      (node) =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.onPress === 'function',
    )
    .map((node) => node.props.accessibilityLabel);
}

async function pressPrivacyPolicy() {
  await act(async () => {
    section.root
      .find(
        (node) =>
          node.props.accessibilityLabel === '개인정보 처리방침' &&
          typeof node.props.onPress === 'function',
      )
      .props.onPress();
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  process.env.EXPO_PUBLIC_WEB_URL = 'https://billit.kr/';
});

afterEach(async () => {
  await act(async () => section.unmount());
  process.env.EXPO_PUBLIC_WEB_URL = originalWebUrl;
});

it('개인정보 처리방침 메뉴를 문의 및 신고 바로 아래에 보여준다', async () => {
  await renderSection();

  expect(getMenuLabels()).toEqual([
    '버그 제보',
    '문의 및 신고',
    '개인정보 처리방침',
  ]);
});

it('누르면 개인정보 처리방침을 앱 내 브라우저로 연다', async () => {
  await renderSection();
  await pressPrivacyPolicy();

  expect(openTermsContent).toHaveBeenCalledWith(
    'https://billit.kr/terms/privacy',
  );
  expect(handleShowToast).not.toHaveBeenCalled();
});

it('열지 못하면 토스트로 안내한다', async () => {
  jest.mocked(openTermsContent).mockRejectedValueOnce(new Error('failed'));
  await renderSection();
  await pressPrivacyPolicy();

  expect(handleShowToast).toHaveBeenCalledWith(
    '개인정보 처리방침을 열지 못했어요. 잠시 후 다시 시도해주세요.',
  );
});

it.each([
  ['없으면', undefined],
  ['https가 아니면', 'http://192.168.0.10:3000'],
])('웹 주소가 %s 열지 않고 안내한다', async (_name, webUrl) => {
  if (webUrl) process.env.EXPO_PUBLIC_WEB_URL = webUrl;
  else delete process.env.EXPO_PUBLIC_WEB_URL;

  await renderSection();
  await pressPrivacyPolicy();

  expect(openTermsContent).not.toHaveBeenCalled();
  expect(handleShowToast).toHaveBeenCalledWith('안내 내용을 준비하고 있어요.');
});

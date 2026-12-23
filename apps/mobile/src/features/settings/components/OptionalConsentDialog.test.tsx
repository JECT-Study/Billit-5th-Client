import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { openTermsContent } from '@/features/auth/services/openTermsContent';
import { OptionalConsentDialog } from '@/features/settings/components/OptionalConsentDialog';
import { OPTIONAL_CONSENT_ITEMS } from '@/features/settings/optionalConsentItems';

jest.mock('@/features/auth/services/openTermsContent', () => ({
  ...jest.requireActual('@/features/auth/services/openTermsContent'),
  openTermsContent: jest.fn(async () => undefined),
}));

const originalWebUrl = process.env.EXPO_PUBLIC_WEB_URL;
const handleError = jest.fn();
const handleCancel = jest.fn();
const handleAgree = jest.fn();
let dialog: ReactTestRenderer;

async function pressTerms(itemIndex: number) {
  await act(async () => {
    dialog = create(
      <OptionalConsentDialog
        item={OPTIONAL_CONSENT_ITEMS[itemIndex] ?? null}
        onCancel={handleCancel}
        onAgree={handleAgree}
        onError={handleError}
      />,
    );
  });
  await act(async () => {
    await dialog.root
      .find(
        (node) =>
          node.props.accessibilityRole === 'link' &&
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
  await act(async () => dialog.unmount());
  process.env.EXPO_PUBLIC_WEB_URL = originalWebUrl;
});

it.each([
  [0, 'https://billit.kr/terms/usage_analytics'],
  [1, 'https://billit.kr/terms/error_analytics'],
  [2, 'https://billit.kr/terms/ocr'],
])('%i번 항목의 동의서를 앱 내 브라우저로 연다', async (index, url) => {
  await pressTerms(index);

  expect(openTermsContent).toHaveBeenCalledWith(url);
});

it.each([
  ['없으면', undefined],
  ['https가 아니면', 'http://192.168.0.10:3000'],
])('웹 주소가 %s 열지 않고 안내한다', async (_name, webUrl) => {
  if (webUrl) process.env.EXPO_PUBLIC_WEB_URL = webUrl;
  else delete process.env.EXPO_PUBLIC_WEB_URL;

  await pressTerms(0);

  expect(openTermsContent).not.toHaveBeenCalled();
  expect(handleError).toHaveBeenCalledWith('동의서를 준비하고 있어요.');
});

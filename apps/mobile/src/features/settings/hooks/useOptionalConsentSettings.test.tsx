import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create } from 'react-test-renderer';

import { useOptionalConsentSettings } from '@/features/settings/hooks/useOptionalConsentSettings';
import { meKeys } from '@/features/settings/meKeys';
import { OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE } from '@/features/settings/optionalConsentItems';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';
import { getOptionalConsents } from '@/features/settings/services/optionalConsentsApi';
import { changeOptionalConsents } from '@/features/settings/services/telemetryConsent';

jest.mock('@/features/settings/services/optionalConsentsApi', () => ({
  getOptionalConsents: jest.fn(),
}));
jest.mock('@/features/settings/services/telemetryConsent', () => ({
  changeOptionalConsents: jest.fn(),
}));

type Settings = ReturnType<typeof useOptionalConsentSettings>;

const allOff: OptionalConsents = {
  isOverseasTransferAgreed: false,
  isUsageAnalyticsAgreed: false,
  isErrorAnalyticsAgreed: false,
};
const allOn: OptionalConsents = {
  isOverseasTransferAgreed: true,
  isUsageAnalyticsAgreed: true,
  isErrorAnalyticsAgreed: true,
};
const onError = jest.fn();
let queryClient: QueryClient;
let settings: Settings;

function Probe({ onRender }: { onRender: (value: Settings) => void }) {
  onRender(useOptionalConsentSettings(onError));
  return null;
}

function getConsents() {
  return queryClient.getQueryData<OptionalConsents>(meKeys.optionalConsents());
}

function getSentChanges() {
  return jest
    .mocked(changeOptionalConsents)
    .mock.calls.map(([changes]) => changes);
}

async function renderSettings(serverConsents: OptionalConsents) {
  jest.mocked(getOptionalConsents).mockResolvedValue(serverConsents);
  act(() => {
    create(
      <QueryClientProvider client={queryClient}>
        <Probe
          onRender={(value) => {
            settings = value;
          }}
        />
      </QueryClientProvider>,
    );
  });
  // React Query가 조회 결과를 타이머로 미뤄 반영해서, 느린 CI에서는 한 번만 기다리면 아직 비어 있다.
  for (let i = 0; i < 50 && !settings.consentsQuery.isSuccess; i += 1) {
    await act(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
  }
  expect(settings.consentsQuery.isSuccess).toBe(true);
}

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  jest
    .mocked(changeOptionalConsents)
    .mockImplementation(async (changes) => ({ ...allOff, ...changes }));
});

afterEach(() => queryClient.clear());

it('동의 기록이 없는 회원은 모두 꺼짐으로 받는다', async () => {
  await renderSettings(allOff);

  expect(settings.consentsQuery.data).toEqual(allOff);
});

it('켜면 화면에 바로 반영하고 그 항목만 보낸다', async () => {
  await renderSettings(allOff);
  jest
    .mocked(changeOptionalConsents)
    .mockReturnValue(new Promise(() => undefined));

  await act(async () => {
    void settings.handleChange('isUsageAnalyticsAgreed', true);
  });

  expect(getConsents()?.isUsageAnalyticsAgreed).toBe(true);
  expect(getSentChanges()).toEqual([{ isUsageAnalyticsAgreed: true }]);
});

it('철회하면 그 항목만 보내고 다른 항목은 그대로 둔다', async () => {
  await renderSettings(allOn);
  jest
    .mocked(changeOptionalConsents)
    .mockResolvedValue({ ...allOn, isErrorAnalyticsAgreed: false });

  await act(() => settings.handleChange('isErrorAnalyticsAgreed', false));

  expect(getSentChanges()).toEqual([{ isErrorAnalyticsAgreed: false }]);
  expect(getConsents()).toEqual({ ...allOn, isErrorAnalyticsAgreed: false });
});

it('저장에 실패하면 이전 값으로 되돌리고 안내한다', async () => {
  await renderSettings(allOff);
  jest.mocked(changeOptionalConsents).mockRejectedValue(new Error('server'));

  await act(() => settings.handleChange('isOverseasTransferAgreed', true));

  expect(getConsents()?.isOverseasTransferAgreed).toBe(false);
  expect(onError).toHaveBeenCalledWith(OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE);
  expect(settings.savingFields).toEqual([]);
});

it('저장하는 동안 같은 항목을 다시 누르면 무시한다', async () => {
  await renderSettings(allOff);
  jest
    .mocked(changeOptionalConsents)
    .mockReturnValue(new Promise(() => undefined));

  await act(async () => {
    void settings.handleChange('isOverseasTransferAgreed', true);
  });
  await act(async () => {
    void settings.handleChange('isOverseasTransferAgreed', false);
  });

  expect(settings.savingFields).toEqual(['isOverseasTransferAgreed']);
  expect(changeOptionalConsents).toHaveBeenCalledTimes(1);
});

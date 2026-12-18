import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, create } from 'react-test-renderer';

import { useReceiptConsentGate } from '@/features/expense/receipt/hooks/useReceiptConsentGate';
import { RECEIPT_CONSENT_SAVE_FAILURE_MESSAGE } from '@/features/expense/receipt/receiptConsent';
import { meKeys } from '@/features/settings/meKeys';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';
import { getOptionalConsents } from '@/features/settings/services/optionalConsentsApi';
import { changeOptionalConsents } from '@/features/settings/services/telemetryConsent';

jest.mock('@/features/settings/services/optionalConsentsApi', () => ({
  getOptionalConsents: jest.fn(),
}));
jest.mock('@/features/settings/services/telemetryConsent', () => ({
  changeOptionalConsents: jest.fn(),
}));

type Gate = ReturnType<typeof useReceiptConsentGate>;

function toConsents(isOverseasTransferAgreed: boolean): OptionalConsents {
  return {
    isOverseasTransferAgreed,
    isUsageAnalyticsAgreed: false,
    isErrorAnalyticsAgreed: false,
  };
}

const onError = jest.fn();
const onAllowed = jest.fn();
let queryClient: QueryClient;
let gate: Gate;

function Probe({ onRender }: { onRender: (value: Gate) => void }) {
  onRender(useReceiptConsentGate(onError));
  return null;
}

function renderGate() {
  act(() => {
    create(
      <QueryClientProvider client={queryClient}>
        <Probe
          onRender={(value) => {
            gate = value;
          }}
        />
      </QueryClientProvider>,
    );
  });
}

function setCachedConsents(consents: OptionalConsents) {
  queryClient.setQueryData(meKeys.optionalConsents(), consents);
}

beforeEach(() => {
  jest.resetAllMocks();
  queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  renderGate();
});

afterEach(() => queryClient.clear());

it('동의한 회원은 조회와 팝업 없이 바로 스캔한다', async () => {
  setCachedConsents(toConsents(true));

  await act(() => gate.requestScan(onAllowed));

  expect(onAllowed).toHaveBeenCalledTimes(1);
  expect(getOptionalConsents).not.toHaveBeenCalled();
  expect(gate.consentDialog.visible).toBe(false);
});

it('동의 기록이 캐시에 없으면 한 번 조회해 판단한다', async () => {
  jest.mocked(getOptionalConsents).mockResolvedValue(toConsents(true));

  await act(() => gate.requestScan(onAllowed));

  expect(getOptionalConsents).toHaveBeenCalledTimes(1);
  expect(onAllowed).toHaveBeenCalledTimes(1);
});

it('동의 조회에 실패하면 스캔을 막지 않는다', async () => {
  jest.mocked(getOptionalConsents).mockRejectedValue(new Error('network'));

  await act(() => gate.requestScan(onAllowed));

  expect(onAllowed).toHaveBeenCalledTimes(1);
  expect(gate.consentDialog.visible).toBe(false);
});

it('동의하지 않은 회원에게는 스캔 대신 팝업을 띄운다', async () => {
  setCachedConsents(toConsents(false));

  await act(() => gate.requestScan(onAllowed));

  expect(onAllowed).not.toHaveBeenCalled();
  expect(gate.consentDialog.visible).toBe(true);
});

it('팝업에서 동의를 저장하면 스캔을 이어 간다', async () => {
  setCachedConsents(toConsents(false));
  jest.mocked(changeOptionalConsents).mockResolvedValue(toConsents(true));
  await act(() => gate.requestScan(onAllowed));

  await act(() => gate.consentDialog.onAgree());

  expect(jest.mocked(changeOptionalConsents).mock.calls[0]?.[0]).toEqual({
    isOverseasTransferAgreed: true,
  });
  expect(onAllowed).toHaveBeenCalledTimes(1);
  expect(gate.consentDialog.visible).toBe(false);
});

it('동의 저장에 실패하면 스캔하지 않고 안내한다', async () => {
  setCachedConsents(toConsents(false));
  jest.mocked(changeOptionalConsents).mockRejectedValue(new Error('server'));
  await act(() => gate.requestScan(onAllowed));

  await act(() => gate.consentDialog.onAgree());

  expect(onAllowed).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledWith(RECEIPT_CONSENT_SAVE_FAILURE_MESSAGE);
  expect(gate.consentDialog.visible).toBe(false);
});

it('취소하면 스캔하지 않고 팝업을 닫는다', async () => {
  setCachedConsents(toConsents(false));
  await act(() => gate.requestScan(onAllowed));

  act(() => gate.consentDialog.onCancel());

  expect(onAllowed).not.toHaveBeenCalled();
  expect(gate.consentDialog.visible).toBe(false);
});

it('서버가 동의 없음으로 거절하면 캐시를 고치고 팝업을 띄워, 다음 스캔은 요청 전에 막는다', async () => {
  setCachedConsents(toConsents(true));
  const retry = jest.fn();

  act(() => gate.handleConsentRequired(retry));

  expect(gate.consentDialog.visible).toBe(true);
  expect(
    queryClient.getQueryData<OptionalConsents>(meKeys.optionalConsents())
      ?.isOverseasTransferAgreed,
  ).toBe(false);

  act(() => gate.consentDialog.onCancel());
  await act(() => gate.requestScan(onAllowed));

  expect(onAllowed).not.toHaveBeenCalled();
  expect(gate.consentDialog.visible).toBe(true);
});

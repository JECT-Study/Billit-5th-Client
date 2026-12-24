import { logEvent } from '@react-native-firebase/analytics';
import {
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useReceiveTransferMutation } from './useReceiveTransferMutation';
import { settlementKeys } from '@/features/settlement/settlementKeys';
import { setAnalyticsEnabled } from '@/lib/analytics';

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/settlement/services/settlementApi', () => ({
  receiveTransfer: jest.fn(),
}));
jest.mock('@/lib/telemetry', () => ({
  getTelemetryEnvironment: jest.fn(() => 'preview'),
}));

const key = settlementKeys.myStatement('900');
let queryClient: QueryClient;

beforeAll(() => setAnalyticsEnabled(true));

beforeEach(() => {
  jest.mocked(useMutation).mockReset();
  jest.mocked(logEvent).mockClear();
  queryClient = new QueryClient();
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
  queryClient.setQueryData(key, {
    settlementId: '900',
    status: 'IN_PROGRESS',
    settlementMethod: 'KRW_UNIFIED',
    createdAt: '2026-11-05T01:00:00Z',
    transfers: [{ transferId: '1', receivedAt: null, isReceivable: true }],
  });
});
afterEach(() => queryClient.clear());

function succeed(data: unknown, variables: string) {
  const options = jest.mocked(useMutation).mock.calls[0]?.[0];
  const onSuccess = options?.onSuccess as unknown as (
    data: unknown,
    variables: string,
  ) => void;
  onSuccess(data, variables);
}

it('받았어요에 성공하면 정산 ID로 연 내 정산서에도 반영하고 새로 받게 한다', () => {
  useReceiveTransferMutation('123', '900');
  succeed(
    {
      transferId: '1',
      receivedAt: '2026-11-06T01:00:00Z',
      settlementId: '900',
      status: 'COMPLETED',
    },
    '1',
  );
  expect(queryClient.getQueryData(key)).toMatchObject({
    status: 'COMPLETED',
    transfers: [{ receivedAt: '2026-11-06T01:00:00Z', isReceivable: false }],
  });
  expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
});

function receipt(status: string) {
  return {
    transferId: '1',
    receivedAt: '2026-11-06T01:00:00Z',
    settlementId: '900',
    status,
  };
}

it('받았어요로 정산이 끝나면 받음 확인과 정산 완료를 기록한다', () => {
  useReceiveTransferMutation('123', '900');
  succeed(receipt('COMPLETED'), '1');

  expect(logEvent).toHaveBeenCalledWith(
    expect.anything(),
    'confirm_receipt_payment',
    { settlement_type: 'krw_unified' },
  );
  expect(logEvent).toHaveBeenCalledWith(
    expect.anything(),
    'complete_settlement',
    { settlement_type: 'krw_unified', elapsed_sec: 86_400 },
  );
});

it('정산이 아직 진행 중이면 받음 확인만 기록한다', () => {
  useReceiveTransferMutation('123', '900');
  succeed(receipt('IN_PROGRESS'), '1');

  expect(logEvent).toHaveBeenCalledTimes(1);
  expect(logEvent).toHaveBeenCalledWith(
    expect.anything(),
    'confirm_receipt_payment',
    { settlement_type: 'krw_unified' },
  );
});

it('캐시에 정산서가 없으면 기록하지 않고 나머지 처리를 이어 간다', () => {
  queryClient.clear();
  const detailKey = settlementKeys.detail('123', '900');
  queryClient.setQueryData(detailKey, {});
  useReceiveTransferMutation('123', '900');

  expect(() => succeed(receipt('COMPLETED'), '1')).not.toThrow();
  expect(logEvent).not.toHaveBeenCalled();
  expect(queryClient.getQueryState(detailKey)?.isInvalidated).toBe(true);
});

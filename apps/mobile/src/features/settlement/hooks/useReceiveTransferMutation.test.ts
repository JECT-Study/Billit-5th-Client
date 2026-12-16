import {
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useReceiveTransferMutation } from './useReceiveTransferMutation';
import { settlementKeys } from '@/features/settlement/settlementKeys';

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/settlement/services/settlementApi', () => ({
  receiveTransfer: jest.fn(),
}));

const key = settlementKeys.myStatement('900');
let queryClient: QueryClient;

beforeEach(() => {
  jest.mocked(useMutation).mockReset();
  queryClient = new QueryClient();
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
  queryClient.setQueryData(key, {
    settlementId: '900',
    status: 'IN_PROGRESS',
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

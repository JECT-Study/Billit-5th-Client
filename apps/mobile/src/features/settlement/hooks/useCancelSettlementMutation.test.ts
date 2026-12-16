import {
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useCancelSettlementMutation } from './useCancelSettlementMutation';
import { settlementKeys } from '@/features/settlement/settlementKeys';

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/settlement/services/settlementApi', () => ({
  cancelSettlement: jest.fn(),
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

it('정산을 취소하면 정산 ID로 연 내 정산서를 새로 받게 한다', () => {
  useCancelSettlementMutation('123');
  succeed({ settlementId: '900', status: 'CANCELED' }, '900');
  expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
});

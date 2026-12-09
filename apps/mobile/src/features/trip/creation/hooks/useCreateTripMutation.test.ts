import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useCreateTripMutation } from '@/features/trip/creation/hooks/useCreateTripMutation';
import { tripKeys } from '@/features/trip/tripKeys';
import { createTrip } from '@/features/trip/services/tripApi';
import { trackEvent } from '@/lib/analytics';

jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock('@/features/trip/services/tripApi', () => ({
  createTrip: jest.fn(),
}));

jest.mock('@/lib/analytics', () => ({ trackEvent: jest.fn() }));

describe('useCreateTripMutation', () => {
  const invalidateQueries = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(useQueryClient).mockReturnValue({
      invalidateQueries,
    } as never);
  });

  it('여행방 생성에 성공하면 모든 여행 목록 캐시를 갱신한다', async () => {
    useCreateTripMutation();

    const options = jest.mocked(useMutation).mock.calls[0]?.[0];
    const onSuccess = options?.onSuccess as
      | ((trip: unknown, variables: unknown) => Promise<unknown>)
      | undefined;

    expect(options).toMatchObject({ mutationFn: createTrip, retry: false });

    await onSuccess?.(
      {},
      { request: { memberCapacity: 4 }, idempotencyKey: 'key' },
    );

    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: tripKeys.lists(),
    });
    expect(trackEvent).toHaveBeenCalledWith('create_trip', {
      participant_count: 4,
    });
  });
});

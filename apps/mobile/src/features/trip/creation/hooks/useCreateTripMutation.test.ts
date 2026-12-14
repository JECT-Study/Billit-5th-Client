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

  it('여행방 생성에 성공하면 목록 갱신을 기다리지 않고 완료한다', () => {
    invalidateQueries.mockReturnValue(new Promise(() => {}));
    useCreateTripMutation();

    const options = jest.mocked(useMutation).mock.calls[0]?.[0];
    const onSuccess = options?.onSuccess as
      ((trip: unknown, variables: unknown) => unknown) | undefined;

    expect(options).toMatchObject({ mutationFn: createTrip, retry: false });

    const result = onSuccess?.(
      {},
      { request: { memberCapacity: 4 }, idempotencyKey: 'key' },
    );

    expect(result).toBeUndefined();
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: tripKeys.lists(),
    });
    expect(trackEvent).toHaveBeenCalledWith('create_trip', {
      participant_count: 4,
    });
  });
});

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useLeaveTripMutation } from '@/features/trip/list/hooks/useLeaveTripMutation';
import { leaveTrip } from '@/features/trip/services/tripApi';
import { tripKeys } from '@/features/trip/tripKeys';

jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));

jest.mock('@/features/trip/services/tripApi', () => ({
  leaveTrip: jest.fn(),
}));

describe('useLeaveTripMutation', () => {
  const removeQueries = jest.fn();
  const invalidateQueries = jest.fn();

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(useQueryClient).mockReturnValue({
      removeQueries,
      invalidateQueries,
    } as never);
  });

  it('성공하면 목록을 무효화하고 나간 여행의 상세 캐시를 지운다', async () => {
    useLeaveTripMutation();

    const options = jest.mocked(useMutation).mock.calls[0]?.[0];
    const onSuccess = options?.onSuccess as unknown as (
      data: void,
      tripId: string,
    ) => Promise<unknown>;

    expect(options).toMatchObject({ mutationFn: leaveTrip, retry: false });

    await onSuccess(undefined, 'trip-1');

    expect(removeQueries).toHaveBeenCalledWith({
      queryKey: tripKeys.detail('trip-1'),
    });
    expect(invalidateQueries).toHaveBeenCalledWith({
      queryKey: tripKeys.lists(),
    });
  });
});

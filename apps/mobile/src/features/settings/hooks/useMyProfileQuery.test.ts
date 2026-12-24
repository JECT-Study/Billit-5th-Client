import { useQuery } from '@tanstack/react-query';

import { useMyProfileQuery } from '@/features/settings/hooks/useMyProfileQuery';
import { meKeys } from '@/features/settings/meKeys';
import { getMe } from '@/features/settings/services/meApi';

jest.mock('@tanstack/react-query', () => ({
  useQuery: jest.fn(),
}));

jest.mock('@/features/settings/services/meApi', () => ({
  getMe: jest.fn(),
}));

describe('useMyProfileQuery', () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('내 프로필 쿼리 키로 USER-04를 조회한다', () => {
    useMyProfileQuery();

    expect(useQuery).toHaveBeenCalledWith({
      queryKey: meKeys.profile(),
      queryFn: getMe,
    });
  });
});

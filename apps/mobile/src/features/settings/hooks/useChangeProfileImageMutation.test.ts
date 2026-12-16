import {
  QueryClient,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';

import { useChangeProfileImageMutation } from '@/features/settings/hooks/useChangeProfileImageMutation';
import { meKeys } from '@/features/settings/meKeys';
import { tripKeys } from '@/features/trip/tripKeys';

jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useMutation: jest.fn(),
  useQueryClient: jest.fn(),
}));
jest.mock('@/features/settings/services/meApi', () => ({
  changeProfileImage: jest.fn(),
}));

const profileImageUrl = 'https://cdn.example.com/new.jpg';
let queryClient: QueryClient;

beforeEach(() => {
  jest.mocked(useMutation).mockReset();
  queryClient = new QueryClient();
  jest.mocked(useQueryClient).mockReturnValue(queryClient);
});
afterEach(() => queryClient.clear());

function succeed() {
  const options = jest.mocked(useMutation).mock.calls[0]?.[0];
  const onSuccess = options?.onSuccess as unknown as (data: {
    profileImageUrl: string;
  }) => void;
  onSuccess({ profileImageUrl });
}

it('사진 변경에 성공하면 내 정보에 새 주소를 반영한다', () => {
  queryClient.setQueryData(meKeys.profile(), {
    memberId: '1',
    nickname: '민지',
    profileImageUrl: null,
    socialProvider: 'KAKAO',
  });

  useChangeProfileImageMutation();
  succeed();

  expect(queryClient.getQueryData(meKeys.profile())).toMatchObject({
    nickname: '민지',
    profileImageUrl,
  });
});

it('사진 변경에 성공하면 모든 여행 상세를 새로 받게 하고 목록은 그대로 둔다', () => {
  const listKey = tripKeys.list('2026-12-16');
  const detailKeys = [tripKeys.detail('1'), tripKeys.detail('2')];
  [listKey, ...detailKeys].forEach((key) => queryClient.setQueryData(key, {}));

  useChangeProfileImageMutation();
  succeed();

  detailKeys.forEach((key) =>
    expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true),
  );
  expect(queryClient.getQueryState(listKey)?.isInvalidated).toBe(false);
});

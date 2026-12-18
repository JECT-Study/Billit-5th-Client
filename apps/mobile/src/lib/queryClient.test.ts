import { focusManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

import { reportError } from '@/lib/sentry';

import { connectQueryFocusToAppState, queryClient } from './queryClient';

jest.mock('@/lib/sentry', () => ({ reportError: jest.fn() }));

afterEach(() => {
  jest.clearAllMocks();
  queryClient.clear();
});

it('조회와 변경에서 난 오류를 보고한다', async () => {
  const queryError = new Error('조회');
  const mutationError = new Error('변경');

  await queryClient.prefetchQuery({
    queryKey: ['test'],
    queryFn: () => Promise.reject(queryError),
  });
  await queryClient
    .getMutationCache()
    .build(queryClient, { mutationFn: () => Promise.reject(mutationError) })
    .execute(undefined)
    .catch(() => undefined);

  expect(jest.mocked(reportError).mock.calls).toEqual([
    [queryError],
    [mutationError],
  ]);
});

it('앱 상태가 active면 쿼리 포커스로, 그 밖이면 포커스 해제로 알린다', () => {
  let listener: (status: AppStateStatus) => void = () => {};
  const remove = jest.fn();
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_type, handler) => {
      listener = handler as (status: AppStateStatus) => void;
      return { remove } as never;
    });

  connectQueryFocusToAppState();

  listener('background');
  expect(focusManager.isFocused()).toBe(false);
  listener('active');
  expect(focusManager.isFocused()).toBe(true);
});

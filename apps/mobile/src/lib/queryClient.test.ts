import { focusManager } from '@tanstack/react-query';
import { AppState, type AppStateStatus } from 'react-native';

import { connectQueryFocusToAppState } from './queryClient';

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

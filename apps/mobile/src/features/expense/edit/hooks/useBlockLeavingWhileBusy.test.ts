import { useNavigation, useNavigationContainerRef } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';

import { useBlockLeavingWhileBusy } from './useBlockLeavingWhileBusy';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useNavigation: jest.fn(),
  useNavigationContainerRef: jest.fn(),
}));
jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: jest.fn(),
}));

it('저장이 완료되면 상위 스택을 대상으로 한 이동을 루트에서 다시 실행한다', () => {
  const dispatch = jest.fn();
  const childDispatch = jest.fn();
  jest
    .mocked(useNavigation)
    .mockReturnValue({ dispatch: childDispatch } as never);
  jest.mocked(useNavigationContainerRef).mockReturnValue({
    current: { dispatch },
  } as never);

  useBlockLeavingWhileBusy(true, () => false);

  const callback = jest.mocked(usePreventRemove).mock.calls[0]![1];
  const action = {
    type: 'POP_TO',
    target: 'outer-stack',
    payload: { name: 'trip' },
  };
  callback({ data: { action } } as never);

  expect(dispatch).toHaveBeenCalledWith(action);
  expect(childDispatch).not.toHaveBeenCalled();
});

it('저장 중에는 화면 이동을 다시 실행하지 않는다', () => {
  const dispatch = jest.fn();
  jest.mocked(useNavigationContainerRef).mockReturnValue({
    current: { dispatch },
  } as never);
  jest.mocked(usePreventRemove).mockClear();

  useBlockLeavingWhileBusy(true, () => true);
  jest.mocked(usePreventRemove).mock.calls[0]![1]({
    data: { action: { type: 'POP' } },
  } as never);

  expect(dispatch).not.toHaveBeenCalled();
});

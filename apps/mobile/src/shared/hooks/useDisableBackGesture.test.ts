import { useNavigation } from 'expo-router';
import { useEffect } from 'react';

import { useDisableBackGesture } from './useDisableBackGesture';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: jest.fn(),
}));
jest.mock('expo-router', () => ({
  useNavigation: jest.fn(),
}));

function createNavigations() {
  const parent = { setOptions: jest.fn(), getParent: () => undefined };
  const child = { setOptions: jest.fn(), getParent: () => parent };
  jest.mocked(useNavigation).mockReturnValue(child as never);
  return { child, parent };
}

function runEffect() {
  const effect = jest.mocked(useEffect).mock.calls.at(-1)![0];
  return effect() as () => void;
}

beforeEach(() => jest.clearAllMocks());

it('비활성화하면 현재 화면과 바깥 스택의 스와이프를 모두 끈다', () => {
  const { child, parent } = createNavigations();

  useDisableBackGesture(true);
  runEffect();

  expect(child.setOptions).toHaveBeenCalledWith({ gestureEnabled: false });
  expect(parent.setOptions).toHaveBeenCalledWith({ gestureEnabled: false });
});

it('정리할 때 바깥 스택까지 스와이프를 다시 켠다', () => {
  const { child, parent } = createNavigations();

  useDisableBackGesture(true);
  runEffect()();

  expect(child.setOptions).toHaveBeenLastCalledWith({ gestureEnabled: true });
  expect(parent.setOptions).toHaveBeenLastCalledWith({ gestureEnabled: true });
});

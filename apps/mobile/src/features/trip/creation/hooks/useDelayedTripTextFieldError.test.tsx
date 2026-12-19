import { useState } from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { useDelayedTripTextFieldError } from '@/features/trip/creation/hooks/useDelayedTripTextFieldError';

let result: ReturnType<typeof useDelayedTripTextFieldError>;
let changeValue: (value: string) => void;
let renderer: ReactTestRenderer;

function Probe({
  onRender,
}: {
  onRender: (
    validation: ReturnType<typeof useDelayedTripTextFieldError>,
    change: (value: string) => void,
  ) => void;
}) {
  const [value, setValue] = useState('');
  const validation = useDelayedTripTextFieldError('nickname', value);
  function handleChange(nextValue: string) {
    validation.clearError();
    setValue(nextValue);
  }
  onRender(validation, handleChange);
  return null;
}

beforeEach(() => {
  jest.useFakeTimers();
  act(() => {
    renderer = create(
      <Probe
        onRender={(validation, change) => {
          result = validation;
          changeValue = change;
        }}
      />,
    );
  });
});

afterEach(() => {
  act(() => renderer.unmount());
  jest.useRealTimers();
});

it('입력이 멈춘 뒤에만 오류를 표시하고 입력이 계속되면 대기 시간을 다시 센다', () => {
  act(() => changeValue('민@'));
  act(() => jest.advanceTimersByTime(500));
  expect(result.errorMessage).toBeUndefined();

  act(() => changeValue('민@지'));
  act(() => jest.advanceTimersByTime(699));
  expect(result.errorMessage).toBeUndefined();
  act(() => jest.advanceTimersByTime(1));
  expect(result.errorMessage).toBe('공백 또는 특수문자는 포함할 수 없어요.');
});

it('즉시 검증할 수 있고 수정하면 기존 오류가 바로 사라진다', () => {
  act(() => changeValue('민@'));
  act(() => result.validateNow());
  expect(result.errorMessage).toBe('공백 또는 특수문자는 포함할 수 없어요.');

  act(() => changeValue('민지'));
  expect(result.errorMessage).toBeUndefined();
});

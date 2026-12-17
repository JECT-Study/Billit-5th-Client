import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { TextInput } from 'react-native';

import { ExpenseInput } from '@/features/expense/shared/components/ExpenseFormFields';

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useId: () => 'test-input',
  useState: (initial: unknown) => [initial, jest.fn()],
}));

type ElementProps = { children?: ReactNode; [key: string]: unknown };

function findInput(node: ReactNode): ReactElement<ElementProps> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findInput(child);
      if (found) return found;
    }
    return undefined;
  }
  if (!isValidElement<ElementProps>(node)) return undefined;
  if (node.type === TextInput) return node;
  return findInput(node.props.children);
}

it('제한을 초과하는 기존 지출명을 한 글자씩 줄일 수 있지만 늘릴 수는 없다', () => {
  const onChangeText = jest.fn();
  const value = '가'.repeat(25);
  const input = findInput(
    ExpenseInput({
      label: '지출명',
      placeholder: '지출명',
      value,
      maxLength: 20,
      onChangeText,
    }),
  );

  expect(input?.props.maxLength).toBe(25);
  const handleChange = input?.props.onChangeText as (text: string) => void;
  handleChange('가'.repeat(24));
  expect(onChangeText).toHaveBeenCalledWith('가'.repeat(24));
  handleChange('가'.repeat(26));
  expect(onChangeText).toHaveBeenCalledTimes(1);
});

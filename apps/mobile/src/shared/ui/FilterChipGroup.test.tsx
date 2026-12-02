import { isValidElement, type ReactElement, type ReactNode } from 'react';

import { FilterChipGroup } from '@/shared/ui/FilterChipGroup';

type ElementProps = {
  children?: ReactNode;
  onPress?: () => void;
  className?: string;
  accessibilityState?: { selected?: boolean };
};

const options = [
  { label: '전체', value: undefined },
  { label: '정산중', value: 'IN_PROGRESS' },
] as const;

function getChips(tree: ReactNode) {
  if (!isValidElement<ElementProps>(tree)) throw new Error('chips missing');
  return tree.props.children as ReactElement<ElementProps>[];
}

describe('FilterChipGroup', () => {
  it('선택한 칩을 표시하고 누르면 그 값을 넘긴다', () => {
    const onChange = jest.fn();
    const chips = getChips(
      FilterChipGroup({ options, value: 'IN_PROGRESS', onChange }),
    );

    expect(
      chips.map((chip) => chip.props.accessibilityState?.selected),
    ).toEqual([false, true]);

    chips[0]?.props.onPress?.();

    expect(onChange).toHaveBeenCalledWith(undefined);
  });

  it('compact 크기는 기존 여행 상세 칩 간격을 쓴다', () => {
    const chips = getChips(
      FilterChipGroup({
        options,
        value: undefined,
        onChange: jest.fn(),
        size: 'compact',
      }),
    );

    expect(chips[0]?.props.className).toContain('px-10 py-6');
  });
});

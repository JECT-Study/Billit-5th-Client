import { isValidElement, type ReactElement, type ReactNode } from 'react';

import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Text } from '@/shared/ui/Text';

type ElementProps = { children?: ReactNode; [key: string]: unknown };

function collectElements(node: ReactNode): ReactElement<ElementProps>[] {
  if (Array.isArray(node)) return node.flatMap(collectElements);
  if (!isValidElement<ElementProps>(node)) return [];
  return [node, ...collectElements(node.props.children)];
}

function renderDialog(
  props: Partial<Parameters<typeof ConfirmDialog>[0]> = {},
) {
  const tree = ConfirmDialog({
    visible: true,
    title: '제목',
    description: '설명',
    cancelLabel: '취소',
    confirmLabel: '확인',
    onCancel: jest.fn(),
    onConfirm: jest.fn(),
    ...props,
  });
  const elements = collectElements(tree);
  return {
    buttons: elements
      .filter((element) => element.type === Button)
      .map((element) => element.props as Parameters<typeof Button>[0]),
    texts: elements
      .filter((element) => element.type === Text)
      .map((element) => element.props.children),
  };
}

describe('ConfirmDialog', () => {
  it('문자열 설명은 한 문단으로 보여주고 취소·확인 버튼을 둔다', () => {
    const onCancel = jest.fn();
    const onConfirm = jest.fn();
    const { buttons, texts } = renderDialog({ onCancel, onConfirm });

    expect(texts).toEqual(['제목', '설명']);
    expect(buttons.map((button) => button.label)).toEqual(['취소', '확인']);

    buttons[0]?.onPress();
    buttons[1]?.onPress();

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('배열 설명은 항목마다 첫 줄 앞에 글머리를 붙여 보여준다', () => {
    const { texts } = renderDialog({ description: ['첫 항목', '둘째 항목'] });

    expect(texts).toEqual(['제목', '•  첫 항목', '•  둘째 항목']);
  });

  it('확인 라벨이 없으면 취소 버튼 하나만 둔다', () => {
    const { buttons } = renderDialog({
      confirmLabel: undefined,
      onConfirm: undefined,
    });

    expect(buttons.map((button) => button.label)).toEqual(['취소']);
    expect(buttons[0]?.className).toContain('flex-1');
  });

  it('요청 중에는 두 버튼을 막고 취소를 무시한다', () => {
    const onCancel = jest.fn();
    const { buttons } = renderDialog({ onCancel, isConfirming: true });

    expect(buttons.every((button) => button.isDisabled)).toBe(true);

    buttons[0]?.onPress();

    expect(onCancel).not.toHaveBeenCalled();
  });
});

import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable } from 'react-native';

import { LogoHeader } from '@/shared/ui/LogoHeader';
import { Text } from '@/shared/ui/Text';

type ElementProps = { children?: ReactNode; [key: string]: unknown };

function collectElements(node: ReactNode): ReactElement<ElementProps>[] {
  if (Array.isArray(node)) return node.flatMap(collectElements);
  if (!isValidElement<ElementProps>(node)) return [];
  return [node, ...collectElements(node.props.children)];
}

function renderHeader(unreadCount?: number) {
  const elements = collectElements(
    LogoHeader({ unreadCount, onPressNotification: jest.fn() }),
  );
  return {
    texts: elements
      .filter((element) => element.type === Text)
      .map((element) => String(element.props.children)),
    label: elements.find((element) => element.type === Pressable)?.props
      .accessibilityLabel,
  };
}

it.each([undefined, 0])('안 읽은 개수가 %p이면 배지를 숨긴다', (count) => {
  expect(renderHeader(count)).toEqual({ texts: ['Billit'], label: '알림' });
});

it.each([
  [1, '1'],
  [99, '99'],
  [100, '99+'],
])('안 읽은 개수가 %p이면 배지에 %s를 보여준다', (count, badge) => {
  expect(renderHeader(count)).toEqual({
    texts: ['Billit', badge],
    label: `알림, 읽지 않은 알림 ${count}개`,
  });
});

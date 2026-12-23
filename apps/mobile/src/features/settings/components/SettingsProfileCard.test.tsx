import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { Pressable } from 'react-native';

import { SettingsProfileCard } from './SettingsProfileCard';
import type { Me } from '@/features/settings/meSchema';
import { ProfileAvatar } from '@/shared/ui/ProfileAvatar';

type ElementProps = { children?: ReactNode; [key: string]: unknown };

function collectElements(node: ReactNode): ReactElement<ElementProps>[] {
  if (Array.isArray(node)) return node.flatMap(collectElements);
  if (!isValidElement<ElementProps>(node)) return [];
  return [node, ...collectElements(node.props.children)];
}

const profile = {
  nickname: '빌릿',
  profileImageUrl: null,
  socialProvider: 'KAKAO',
} as Me;

function render(onPressAvatar?: () => void) {
  const elements = collectElements(
    SettingsProfileCard({ profile, onPressAvatar }),
  );
  return {
    button: elements.find(({ type }) => type === Pressable)?.props as
      Parameters<typeof Pressable>[0] | undefined,
    hasAvatar: elements.some(({ type }) => type === ProfileAvatar),
  };
}

describe('SettingsProfileCard', () => {
  it('onPressAvatar가 있으면 프로필 사진 변경 버튼을 두고, 누르면 호출한다', () => {
    const onPressAvatar = jest.fn();

    const { button } = render(onPressAvatar);

    expect(button?.accessibilityRole).toBe('button');
    expect(button?.accessibilityLabel).toBe('프로필 사진 변경');
    button?.onPress?.({} as never);
    expect(onPressAvatar).toHaveBeenCalledTimes(1);
  });

  it('onPressAvatar가 없으면 버튼 없이 아바타만 그린다', () => {
    const { button, hasAvatar } = render();

    expect(button).toBeUndefined();
    expect(hasAvatar).toBe(true);
  });
});

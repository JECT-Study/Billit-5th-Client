import { useState, type ReactElement } from 'react';

import { UserFillIcon } from '@/shared/ui/icons';
import { ProfileAvatar } from '@/shared/ui/ProfileAvatar';

jest.mock('react', () => ({
  ...jest.requireActual<typeof import('react')>('react'),
  useState: jest.fn(),
}));

type ContentProps = {
  source?: { uri: string; cacheKey: string };
  onError?: () => void;
};

const path = 'https://cdn.example.com/profile-images/1/a.jpg';
const setFailedUrl = jest.fn();

function renderContent(
  imageUrl: string | null | undefined,
  failedUrl: string | null = null,
) {
  jest.mocked(useState).mockReturnValue([failedUrl, setFailedUrl]);
  const root = ProfileAvatar({ imageUrl, size: 32 }) as ReactElement<{
    children: ReactElement<ContentProps>;
  }>;
  return root.props.children;
}

beforeEach(() => jest.clearAllMocks());

it.each([null, undefined])('주소가 %p이면 기본 아이콘을 보여준다', (url) => {
  expect(renderContent(url).type).toBe(UserFillIcon);
});

it('서명이 달라도 같은 사진이면 같은 캐시 키를 쓴다', () => {
  expect(renderContent(`${path}?X-Amz-Signature=a`).props.source).toEqual({
    uri: `${path}?X-Amz-Signature=a`,
    cacheKey: path,
  });
  expect(
    renderContent(`${path}?X-Amz-Signature=b`).props.source?.cacheKey,
  ).toBe(path);
});

it('사진을 불러오지 못하면 실패한 주소를 기억한다', () => {
  renderContent(path).props.onError?.();

  expect(setFailedUrl).toHaveBeenCalledWith(path);
});

it('실패한 주소는 기본 아이콘을, 새 주소는 사진을 보여준다', () => {
  const failedUrl = `${path}?X-Amz-Signature=a`;
  const newUrl = `${path}?X-Amz-Signature=b`;

  expect(renderContent(failedUrl, failedUrl).type).toBe(UserFillIcon);
  expect(renderContent(newUrl, failedUrl).props.source?.uri).toBe(newUrl);
});

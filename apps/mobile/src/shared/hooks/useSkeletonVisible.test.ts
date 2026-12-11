import { getNextSkeletonChange } from './useSkeletonVisible';

const timing = { delay: 300, minDuration: 500 };

it('로딩이 시작되면 지연 시간 뒤에 스켈레톤을 띄운다', () => {
  expect(
    getNextSkeletonChange({
      ...timing,
      isLoading: true,
      isVisible: false,
      shownAt: 0,
      now: 1000,
    }),
  ).toEqual({ isVisible: true, wait: 300 });
});

it('지연 시간 안에 로딩이 끝나 스켈레톤을 띄우지 않았다면 바꿀 것이 없다', () => {
  expect(
    getNextSkeletonChange({
      ...timing,
      isLoading: false,
      isVisible: false,
      shownAt: 0,
      now: 1000,
    }),
  ).toBeNull();
});

it('로딩 중에 이미 띄운 스켈레톤은 그대로 둔다', () => {
  expect(
    getNextSkeletonChange({
      ...timing,
      isLoading: true,
      isVisible: true,
      shownAt: 1000,
      now: 1200,
    }),
  ).toBeNull();
});

it('띄운 지 최소 유지 시간이 안 됐으면 남은 시간만큼 기다렸다 내린다', () => {
  expect(
    getNextSkeletonChange({
      ...timing,
      isLoading: false,
      isVisible: true,
      shownAt: 1000,
      now: 1200,
    }),
  ).toEqual({ isVisible: false, wait: 300 });
});

it('최소 유지 시간이 지났으면 바로 내린다', () => {
  expect(
    getNextSkeletonChange({
      ...timing,
      isLoading: false,
      isVisible: true,
      shownAt: 1000,
      now: 2000,
    }),
  ).toEqual({ isVisible: false, wait: 0 });
});

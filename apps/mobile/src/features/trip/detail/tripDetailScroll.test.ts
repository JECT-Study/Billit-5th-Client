import { isCloseToScrollEnd, SCROLL_END_THRESHOLD } from './tripDetailScroll';

const metrics = (offset: number) => ({
  layoutMeasurement: { height: 800 },
  contentOffset: { y: offset },
  contentSize: { height: 2000 },
});

it('스크롤이 끝에서 기준 거리 안에 들어오면 끝에 닿은 것으로 본다', () => {
  expect(SCROLL_END_THRESHOLD).toBe(200);
  expect(isCloseToScrollEnd(metrics(0))).toBe(false);
  expect(isCloseToScrollEnd(metrics(999))).toBe(false);
  expect(isCloseToScrollEnd(metrics(1000))).toBe(true);
  expect(isCloseToScrollEnd(metrics(1200))).toBe(true);
});

it('내용이 화면보다 짧으면 처음부터 끝에 닿아 있다', () => {
  expect(
    isCloseToScrollEnd({
      layoutMeasurement: { height: 800 },
      contentOffset: { y: 0 },
      contentSize: { height: 500 },
    }),
  ).toBe(true);
});

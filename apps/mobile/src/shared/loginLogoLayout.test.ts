import { getLoginLogoTop } from './loginLogoLayout';

it('화면 높이와 안전 영역에 따라 로고 위치를 계산한다', () => {
  expect(
    getLoginLogoTop({
      screenHeight: 852,
      insetTop: 59,
      insetBottom: 34,
      buttonCount: 3,
    }),
  ).toBe(212);
  expect(
    getLoginLogoTop({
      screenHeight: 667,
      insetTop: 20,
      insetBottom: 0,
      buttonCount: 3,
    }),
  ).toBe(117);
});

it('버튼이 하나 줄면 버튼과 간격 높이의 절반만큼 내려간다', () => {
  const screen = { screenHeight: 852, insetTop: 59, insetBottom: 34 };

  expect(
    getLoginLogoTop({ ...screen, buttonCount: 2 }) -
      getLoginLogoTop({ ...screen, buttonCount: 3 }),
  ).toBe(34);
});

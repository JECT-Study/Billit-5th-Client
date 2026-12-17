import {
  INITIAL_SPLASH_GATE,
  isSplashGateOpen,
  reduceSplashGate,
} from './useSplashGate';

type Event = Parameters<typeof reduceSplashGate>[1];

function isOpenAfter(...events: Event[]) {
  return isSplashGateOpen(events.reduce(reduceSplashGate, INITIAL_SPLASH_GATE));
}

it('재생만 끝나고 앱이 준비되지 않았으면 스플래시를 유지한다', () => {
  expect(isOpenAfter('animationDone')).toBe(false);
});

it('앱만 준비되고 재생이 끝나지 않았으면 스플래시를 유지한다', () => {
  expect(isOpenAfter('appReady')).toBe(false);
});

it('순서와 관계없이 둘 다 끝나면 스플래시를 닫는다', () => {
  expect(isOpenAfter('animationDone', 'appReady')).toBe(true);
  expect(isOpenAfter('appReady', 'animationDone')).toBe(true);
});

it('닫은 뒤 완료 신호가 다시 와도 스플래시를 다시 띄우지 않는다', () => {
  expect(isOpenAfter('appReady', 'animationDone', 'animationDone')).toBe(true);
});

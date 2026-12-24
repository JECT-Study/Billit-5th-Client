export const LOGIN_LOGO_WIDTH = 87;
export const LOGIN_LOGO_HEIGHT = 89;
export const LOGIN_LOGO_CAPTION_GAP = 27;
export const LOGIN_LOGO_BOTTOM_OFFSET = 98;
export const LOGIN_BUTTON_HEIGHT = 54;
export const LOGIN_BUTTON_GAP = 14;
export const LOGIN_BUTTONS_BOTTOM_PADDING = 29;

const CAPTION_LINE_HEIGHT = 20;

type LoginLogoTopParams = {
  screenHeight: number;
  insetTop: number;
  insetBottom: number;
  buttonCount: number;
};

// 스플래시의 마지막 로고가 로그인 로고와 겹쳐 보이지 않도록 로그인 화면의 배치를 그대로 계산한다.
export function getLoginLogoTop({
  screenHeight,
  insetTop,
  insetBottom,
  buttonCount,
}: LoginLogoTopParams) {
  const buttonsHeight =
    LOGIN_BUTTON_HEIGHT * buttonCount +
    LOGIN_BUTTON_GAP * (buttonCount - 1) +
    LOGIN_BUTTONS_BOTTOM_PADDING;
  const contentHeight =
    LOGIN_LOGO_HEIGHT + LOGIN_LOGO_CAPTION_GAP + CAPTION_LINE_HEIGHT;
  const availableHeight =
    screenHeight -
    insetTop -
    insetBottom -
    buttonsHeight -
    LOGIN_LOGO_BOTTOM_OFFSET;

  return insetTop + (availableHeight - contentHeight) / 2;
}

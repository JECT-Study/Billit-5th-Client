type ScrollMetrics = {
  layoutMeasurement: { height: number };
  contentOffset: { y: number };
  contentSize: { height: number };
};

export const SCROLL_END_THRESHOLD = 200;

export function isCloseToScrollEnd(
  { layoutMeasurement, contentOffset, contentSize }: ScrollMetrics,
  threshold = SCROLL_END_THRESHOLD,
) {
  return (
    layoutMeasurement.height + contentOffset.y >= contentSize.height - threshold
  );
}

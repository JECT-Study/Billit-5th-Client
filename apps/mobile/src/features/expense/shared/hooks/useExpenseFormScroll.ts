import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Keyboard,
  type LayoutChangeEvent,
  type ScrollView,
  type View,
} from 'react-native';

const ERROR_SCROLL_DELAY_MS = 350;
const ERROR_SCROLL_MARGIN = 16;

/**
 * 지출 폼의 스크롤 동작을 모은다.
 * - 품목별 기록에서는 총 금액 입력란이 결제 구분선에 닿을 때까지 위에 붙어 따라온다.
 * - 환율 입력란에 포커스하면 키보드 위로 보이게 끝까지 스크롤한다.
 * - 잘못된 입력란으로 스크롤한다.
 */
export function useExpenseFormScroll(isAmountSticky: boolean) {
  const scrollRef = useRef<ScrollView>(null);
  const [scrollPosition] = useState(() => new Animated.Value(0));
  // 스크롤 위치는 네이티브에서 움직이므로 잘못된 입력란으로 스크롤할 때 쓸 값만 JS에 따로 남긴다.
  const [{ scrollOffset, handleScroll }] = useState(() => {
    const offset = { current: 0 };
    return {
      scrollOffset: offset,
      handleScroll: Animated.event(
        [{ nativeEvent: { contentOffset: { y: scrollPosition } } }],
        {
          useNativeDriver: true,
          listener: (event: {
            nativeEvent: { contentOffset: { y: number } };
          }) => {
            offset.current = event.nativeEvent.contentOffset.y;
          },
        },
      ),
    };
  });

  const [amountFieldY, setAmountFieldY] = useState(0);
  const [amountFieldHeight, setAmountFieldHeight] = useState(0);
  // 스크롤은 잠시 뒤에 실행되므로 영수증 인식처럼 레이아웃이 바뀐 직후에도 최신 값을 읽는다.
  const latestAmountFieldHeight = useRef(0);
  const latestIsAmountSticky = useRef(isAmountSticky);
  useEffect(() => {
    latestIsAmountSticky.current = isAmountSticky;
  }, [isAmountSticky]);
  const [detailsY, setDetailsY] = useState(0);
  const [paymentDividerY, setPaymentDividerY] = useState(0);
  const stickyTravel = Math.max(
    0,
    detailsY + paymentDividerY - amountFieldY - amountFieldHeight,
  );
  const amountTranslateY = isAmountSticky
    ? scrollPosition.interpolate({
        inputRange: [amountFieldY, amountFieldY + Math.max(1, stickyTravel)],
        outputRange: [0, stickyTravel],
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      })
    : 0;

  function handleAmountLayout(event: LayoutChangeEvent) {
    setAmountFieldY(event.nativeEvent.layout.y);
    setAmountFieldHeight(event.nativeEvent.layout.height);
    latestAmountFieldHeight.current = event.nativeEvent.layout.height;
  }
  function handleDetailsLayout(event: LayoutChangeEvent) {
    setDetailsY(event.nativeEvent.layout.y);
  }
  function handlePaymentDividerLayout(event: LayoutChangeEvent) {
    setPaymentDividerY(event.nativeEvent.layout.y);
  }

  const isRateFocused = useRef(false);
  useEffect(() => {
    const subscription = Keyboard.addListener('keyboardDidShow', () => {
      if (isRateFocused.current)
        scrollRef.current?.scrollToEnd({ animated: true });
    });
    return () => subscription.remove();
  }, []);
  function handleRateFocus() {
    isRateFocused.current = true;
    if (Keyboard.isVisible())
      scrollRef.current?.scrollToEnd({ animated: true });
  }
  function handleRateBlur() {
    isRateFocused.current = false;
  }

  const errorScrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const keyboardHideSubscription = useRef<{ remove: () => void } | null>(null);
  useEffect(
    () => () => {
      if (errorScrollTimer.current) clearTimeout(errorScrollTimer.current);
      keyboardHideSubscription.current?.remove();
    },
    [],
  );

  // 키보드가 내려가며 화면 위치가 바뀌므로 다 내려간 뒤에 위치를 잰다.
  function scrollToField(getField: () => View | null | undefined) {
    if (errorScrollTimer.current) clearTimeout(errorScrollTimer.current);
    keyboardHideSubscription.current?.remove();
    function scheduleScroll() {
      keyboardHideSubscription.current?.remove();
      keyboardHideSubscription.current = null;
      errorScrollTimer.current = setTimeout(() => {
        const field = getField();
        const scroll = scrollRef.current;
        if (!field || !scroll) return;
        scroll.getNativeScrollRef()?.measureInWindow((_x, scrollY) => {
          field.measureInWindow((_fieldX, fieldY) => {
            const stickyHeight = latestIsAmountSticky.current
              ? latestAmountFieldHeight.current
              : 0;
            scroll.scrollTo({
              y: Math.max(
                0,
                scrollOffset.current +
                  fieldY -
                  scrollY -
                  ERROR_SCROLL_MARGIN -
                  stickyHeight,
              ),
              animated: true,
            });
          });
        });
      }, ERROR_SCROLL_DELAY_MS);
    }
    if (Keyboard.isVisible()) {
      keyboardHideSubscription.current = Keyboard.addListener(
        'keyboardDidHide',
        scheduleScroll,
      );
      Keyboard.dismiss();
    } else scheduleScroll();
  }

  return {
    scrollRef,
    handleScroll,
    amountTranslateY,
    handleAmountLayout,
    handleDetailsLayout,
    handlePaymentDividerLayout,
    handleRateFocus,
    handleRateBlur,
    scrollToField,
  };
}

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  Animated,
  Dimensions,
  PanResponder,
  type LayoutChangeEvent,
} from 'react-native';

const SHEET_DISMISS_DISTANCE = 100;
const SHEET_DISMISS_VELOCITY = 0.8;
const SHEET_OPEN_DURATION = 220;
const SHEET_CLOSE_DURATION = 180;

export function useParticipantSheetGesture(
  isBusy: boolean,
  onClose: () => void,
  scrollOffset: RefObject<number>,
) {
  const sheetHeight = useRef(0);
  // 화면 밖에서 시작해 열릴 때 직접 올라온다. 딤도 시트와 같이 나타나고 사라진다.
  const [sheetTranslateY] = useState(
    () => new Animated.Value(Dimensions.get('window').height),
  );
  const [dimOpacity] = useState(() => new Animated.Value(0));

  const animateSheet = useCallback(
    (isOpen: boolean, onFinished?: () => void) => {
      const duration = isOpen ? SHEET_OPEN_DURATION : SHEET_CLOSE_DURATION;
      Animated.parallel([
        Animated.timing(sheetTranslateY, {
          toValue: isOpen
            ? 0
            : sheetHeight.current || Dimensions.get('window').height,
          duration,
          useNativeDriver: true,
        }),
        Animated.timing(dimOpacity, {
          toValue: isOpen ? 1 : 0,
          duration,
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) onFinished?.();
      });
    },
    [dimOpacity, sheetTranslateY],
  );

  const sheetPanResponder = useMemo(
    () =>
      // 스크롤 위치와 시트 높이는 제스처 이벤트가 발생했을 때만 읽는다.
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onMoveShouldSetPanResponder: (_event, gesture) =>
          !isBusy &&
          scrollOffset.current <= 0 &&
          gesture.dy > 8 &&
          gesture.dy > Math.abs(gesture.dx) * 1.5,
        onMoveShouldSetPanResponderCapture: (_event, gesture) =>
          !isBusy &&
          scrollOffset.current <= 0 &&
          gesture.dy > 8 &&
          gesture.dy > Math.abs(gesture.dx) * 1.5,
        onPanResponderMove: (_event, gesture) => {
          const dy = Math.max(0, gesture.dy);
          sheetTranslateY.setValue(dy);
          dimOpacity.setValue(
            1 - Math.min(1, dy / (sheetHeight.current || 1000)),
          );
        },
        onPanResponderRelease: (_event, gesture) => {
          const shouldClose =
            gesture.dy > SHEET_DISMISS_DISTANCE ||
            (gesture.dy > 25 && gesture.vy > SHEET_DISMISS_VELOCITY);
          animateSheet(!shouldClose, shouldClose ? onClose : undefined);
        },
        onPanResponderTerminate: () => {
          animateSheet(true);
        },
      }),
    [animateSheet, dimOpacity, isBusy, onClose, scrollOffset, sheetTranslateY],
  );

  function handleSheetLayout(event: LayoutChangeEvent) {
    sheetHeight.current = event.nativeEvent.layout.height;
  }

  useEffect(() => {
    animateSheet(true);
  }, [animateSheet]);

  const animateClose = useCallback(
    (onFinished: () => void = onClose) => {
      animateSheet(false, onFinished);
    },
    [animateSheet, onClose],
  );

  return {
    sheetTranslateY,
    dimOpacity,
    handleSheetLayout,
    sheetPanResponder,
    animateClose,
  };
}

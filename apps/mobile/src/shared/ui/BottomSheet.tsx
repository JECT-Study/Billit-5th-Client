import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  View,
  useWindowDimensions,
} from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import type { ReactNode } from 'react';

export type BottomSheetHandle = {
  close: (afterDismiss?: () => void) => void;
};

type BottomSheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  dismissDisabled?: boolean;
  accessibilityLabel?: string;
  className?: string;
};

export const BottomSheet = forwardRef<BottomSheetHandle, BottomSheetProps>(
  function BottomSheet(
    {
      visible,
      onClose,
      children,
      dismissDisabled = false,
      accessibilityLabel = '바텀시트 닫기',
      className,
    },
    ref,
  ) {
    const { height } = useWindowDimensions();
    const isReducedMotion = useReducedMotion();
    const [offset] = useState(() => new Animated.Value(height));
    const [isMounted, setMounted] = useState(visible);
    const closing = useRef(false);
    const pendingDismiss = useRef<(() => void) | null>(null);

    useEffect(() => {
      if (visible) {
        offset.setValue(height);
        setMounted(true);
      }
    }, [visible, height, offset]);
    useEffect(() => () => offset.stopAnimation(), [offset]);

    function handleDismiss() {
      if (!closing.current) return;
      const callback = pendingDismiss.current;
      pendingDismiss.current = null;
      closing.current = false;
      onClose();
      callback?.();
    }

    function close(afterDismiss?: () => void) {
      if (closing.current) return;
      closing.current = true;
      Animated.timing(offset, {
        toValue: height,
        duration: isReducedMotion ? 0 : 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(({ finished }) => {
        if (!finished) return;
        pendingDismiss.current = afterDismiss ?? null;
        setMounted(false);
        if (Platform.OS !== 'ios') requestAnimationFrame(handleDismiss);
      });
    }

    useImperativeHandle(ref, () => ({ close }));

    function handleShow() {
      Animated.timing(offset, {
        toValue: 0,
        duration: isReducedMotion ? 0 : 240,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }

    function handleRequestClose() {
      if (!dismissDisabled) close();
    }

    return (
      <Modal
        visible={isMounted}
        transparent
        animationType="none"
        onShow={handleShow}
        onDismiss={handleDismiss}
        onRequestClose={handleRequestClose}
      >
        <View className="flex-1 justify-end bg-black/30">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            disabled={dismissDisabled}
            onPress={handleRequestClose}
            className="absolute inset-0"
          />
          <Animated.View
            className={className}
            style={{ transform: [{ translateY: offset }] }}
          >
            {children}
          </Animated.View>
        </View>
      </Modal>
    );
  },
);

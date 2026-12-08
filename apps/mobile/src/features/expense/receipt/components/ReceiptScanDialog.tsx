import { useRef, useState, type ReactNode } from 'react';
import {
  InteractionManager,
  Modal,
  Platform,
  Pressable,
  View,
} from 'react-native';

import type { ReceiptImageSource } from '@/features/expense/receipt/receiptImage';
import { CheckIcon, CloseMdIcon } from '@/shared/ui/icons';
import { GradientText } from '@/shared/ui/GradientText';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

const SCAN_OPTIONS: { source: ReceiptImageSource; label: string }[] = [
  { source: 'camera', label: '사진 촬영' },
  { source: 'gallery', label: '갤러리에서 불러오기' },
];

type ReceiptScanDialogProps = {
  visible: boolean;
  onClose: () => void;
  onSelect: (source: ReceiptImageSource) => void;
  overlay?: ReactNode;
};

// iOS는 팝업이 닫히는 중에 카메라를 열면 열리지 않으므로 닫힌 뒤(onDismiss)에 넘긴다
export function ReceiptScanDialog({
  visible,
  onClose,
  onSelect,
  overlay,
}: ReceiptScanDialogProps) {
  const [selected, setSelected] = useState<ReceiptImageSource | null>(null);
  const pendingSource = useRef<ReceiptImageSource | null>(null);

  function handleFinish() {
    const source = pendingSource.current;
    pendingSource.current = null;
    setSelected(null);
    if (source) onSelect(source);
  }

  function handleSelect(source: ReceiptImageSource) {
    if (pendingSource.current) return;
    pendingSource.current = source;
    setSelected(source);
    onClose();
    if (Platform.OS !== 'ios')
      InteractionManager.runAfterInteractions(handleFinish);
  }

  function handleClose() {
    onClose();
  }

  // onDismiss는 iOS에서만 호출된다
  const handleDismiss = Platform.OS === 'ios' ? handleFinish : undefined;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      onDismiss={handleDismiss}
    >
      <View className="flex-1 items-center justify-center px-24">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          onPress={handleClose}
          className="absolute inset-0"
          style={{ backgroundColor: `${COLORS.black}99` }}
        />
        <View
          accessibilityViewIsModal
          className="rounded-30 bg-surface-default pt-30 pb-30 w-full max-w-[328px] overflow-hidden"
          style={{ transform: [{ translateY: -12 }] }}
        >
          <View className="mb-[22px] w-full max-w-[266px] justify-center self-center px-32">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="닫기"
              onPress={handleClose}
              hitSlop={8}
              className="absolute right-0 z-10"
            >
              <CloseMdIcon size={24} color={COLORS['gray-4']} />
            </Pressable>
            <GradientText
              centered
              text="스캔 방식을 골라주세요"
              size="heading-1"
              family="suit-semibold"
              className="text-heading-1 text-center font-semibold"
              startColor={COLORS['gray-8']}
              endColor={COLORS['teal-gradient-end']}
              accessibilityRole="header"
            />
          </View>
          {SCAN_OPTIONS.map((option) => {
            const isSelected = selected === option.source;
            return (
              <Pressable
                key={option.source}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => handleSelect(option.source)}
                className={`h-[56px] flex-row items-center justify-center gap-10 ${isSelected ? 'bg-sky-10' : ''}`}
              >
                <Text
                  className={`text-body-1 font-medium ${isSelected ? 'text-sky-90' : 'text-strong'}`}
                >
                  {option.label}
                </Text>
                <CheckIcon
                  size={24}
                  color={isSelected ? COLORS['sky-90'] : COLORS['gray-3']}
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      {overlay}
    </Modal>
  );
}

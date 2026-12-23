import { useRef, useState, type ReactNode } from 'react';
import {
  InteractionManager,
  Modal,
  Platform,
  Pressable,
  View,
} from 'react-native';

import { CheckIcon } from '@/shared/ui/icons';
import { GradientText } from '@/shared/ui/GradientText';
import { Text } from '@/shared/ui/Text';
import { COLORS } from '@/theme/theme.generated';

export type ImageSource = 'camera' | 'gallery';

const SOURCE_OPTIONS: { source: ImageSource; label: string }[] = [
  { source: 'camera', label: '사진 촬영' },
  { source: 'gallery', label: '갤러리에서 불러오기' },
];

type ImageSourceDialogProps = {
  visible: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  onSelect: (source: ImageSource) => void;
  overlay?: ReactNode;
};

// iOS는 팝업이 닫히는 중에 카메라를 열면 열리지 않으므로 닫힌 뒤(onDismiss)에 넘긴다
export function ImageSourceDialog({
  visible,
  title,
  description,
  onClose,
  onSelect,
  overlay,
}: ImageSourceDialogProps) {
  const [selected, setSelected] = useState<ImageSource | null>(null);
  const pendingSource = useRef<ImageSource | null>(null);

  function handleFinish() {
    const source = pendingSource.current;
    pendingSource.current = null;
    setSelected(null);
    if (source) onSelect(source);
  }

  function handleSelect(source: ImageSource) {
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
          <View
            className={`w-full px-24 ${description ? 'mb-16 gap-12' : 'mb-[22px]'}`}
          >
            <GradientText
              centered
              text={title}
              size="heading-1"
              family="suit-semibold"
              className="text-heading-1 text-center font-semibold"
              startColor={COLORS['gray-8']}
              endColor={COLORS['teal-gradient-end']}
              accessibilityRole="header"
            />
            {description ? (
              <Text className="text-caption-1 text-secondary text-center font-semibold">
                {description}
              </Text>
            ) : null}
          </View>
          {SOURCE_OPTIONS.map((option) => {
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

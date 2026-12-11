import { Modal, View } from 'react-native';

import { Button, type ButtonVariant } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  description: string | string[];
  cancelLabel: string;
  confirmLabel?: string;
  cancelVariant?: ButtonVariant;
  confirmVariant?: ButtonVariant;
  onCancel: () => void;
  onConfirm?: () => void;
  isConfirming?: boolean;
  inline?: boolean;
};

export function ConfirmDialog({
  visible,
  title,
  description,
  cancelLabel,
  confirmLabel,
  cancelVariant = 'light',
  confirmVariant = 'error',
  onCancel,
  onConfirm,
  isConfirming = false,
  inline = false,
}: ConfirmDialogProps) {
  function handleCancel() {
    if (isConfirming) return;
    onCancel();
  }

  function handleConfirm() {
    onConfirm?.();
  }

  const content = (
    <View
      accessibilityViewIsModal
      className={`${inline ? 'absolute inset-0' : 'flex-1'} items-center justify-center bg-black/60 px-24`}
    >
      <View className="rounded-30 bg-surface-default pt-30 pb-30 w-full px-20">
        <Text className="text-strong text-heading-1 text-center font-semibold">
          {title}
        </Text>
        {Array.isArray(description) ? (
          // 목록 전체를 내용 너비로 줄여 가운데 두어야 글머리가 문구 바로 옆에 붙음
          <View className="mt-[22px] gap-8 self-center">
            {description.map((item) => (
              <View key={item} className="flex-row">
                <Text
                  accessible={false}
                  importantForAccessibility="no"
                  className="text-primary text-body-2 w-[22px] text-center font-semibold"
                >
                  •
                </Text>
                <Text className="text-primary text-body-2 shrink grow text-center font-semibold">
                  {item}
                </Text>
              </View>
            ))}
          </View>
        ) : (
          <Text className="text-primary text-body-2 mt-[22px] text-center font-semibold">
            {description}
          </Text>
        )}
        <View className="mt-[42px] flex-row gap-12">
          <Button
            label={cancelLabel}
            variant={cancelVariant}
            onPress={handleCancel}
            isDisabled={isConfirming}
            className={`${cancelVariant === 'light' ? 'bg-gray-1 ' : ''}flex-1`}
          />
          {confirmLabel ? (
            <Button
              label={confirmLabel}
              variant={confirmVariant}
              onPress={handleConfirm}
              isDisabled={isConfirming}
              className="flex-1"
            />
          ) : null}
        </View>
      </View>
    </View>
  );

  if (inline) return visible ? content : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      {content}
    </Modal>
  );
}

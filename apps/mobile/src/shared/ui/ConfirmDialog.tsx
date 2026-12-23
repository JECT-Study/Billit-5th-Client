import type { ReactNode } from 'react';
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
  compactActions?: boolean;
  narrowPadding?: boolean;
  children?: ReactNode;
  // 네이티브 Modal은 화면 위에 따로 그려져서, 팝업이 떠 있는 동안 보여줄 토스트는 이 안에 넣는다.
  overlay?: ReactNode;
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
  compactActions = false,
  narrowPadding = false,
  children,
  overlay,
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
      <View
        className={`rounded-30 bg-surface-default pt-30 pb-30 w-full ${narrowPadding ? 'px-16' : 'px-20'}`}
      >
        <Text className="text-strong text-heading-1 text-center font-semibold">
          {title}
        </Text>
        {Array.isArray(description) ? (
          // 글머리를 별도 칸에 두면 항목 길이에 따라 문구와 떨어져 보여서 첫 줄 앞에 붙여 함께 가운데 정렬함
          <View className="mt-[22px] gap-8">
            {description.map((item) => (
              <Text
                key={item}
                accessibilityLabel={item}
                className="text-primary text-body-2 text-center font-semibold"
              >
                {`•  ${item}`}
              </Text>
            ))}
          </View>
        ) : (
          <Text className="text-primary text-body-2 mt-[22px] text-center font-semibold">
            {description}
          </Text>
        )}
        {children}
        <View
          className={`${compactActions ? 'mt-[22px]' : 'mt-[42px]'} flex-row gap-12`}
        >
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

  if (inline)
    return visible ? (
      <>
        {content}
        {overlay}
      </>
    ) : null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleCancel}
    >
      {content}
      {overlay}
    </Modal>
  );
}

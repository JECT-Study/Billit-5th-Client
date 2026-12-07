import { Linking } from 'react-native';

import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

type ReceiptPermissionDialogProps = {
  visible: boolean;
  onClose: () => void;
};

export function ReceiptPermissionDialog({
  visible,
  onClose: handleClose,
}: ReceiptPermissionDialogProps) {
  function handleOpenSettings() {
    handleClose();
    void Linking.openSettings();
  }

  return (
    <ConfirmDialog
      visible={visible}
      title="카메라 권한이 필요해요"
      description={'영수증을 촬영하려면\n설정에서 카메라 접근을 허용해주세요.'}
      cancelLabel="닫기"
      confirmLabel="설정으로 이동"
      onCancel={handleClose}
      onConfirm={handleOpenSettings}
    />
  );
}

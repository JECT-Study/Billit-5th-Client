import { Linking } from 'react-native';

import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

type CameraPermissionDialogProps = {
  visible: boolean;
  description: string;
  onClose: () => void;
};

export function CameraPermissionDialog({
  visible,
  description,
  onClose: handleClose,
}: CameraPermissionDialogProps) {
  function handleOpenSettings() {
    handleClose();
    void Linking.openSettings();
  }

  return (
    <ConfirmDialog
      visible={visible}
      title="카메라 권한이 필요해요"
      description={description}
      cancelLabel="닫기"
      confirmLabel="설정으로 이동"
      onCancel={handleClose}
      onConfirm={handleOpenSettings}
    />
  );
}

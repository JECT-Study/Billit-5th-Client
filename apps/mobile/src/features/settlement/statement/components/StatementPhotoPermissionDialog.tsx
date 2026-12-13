import { Linking } from 'react-native';

import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

type StatementPhotoPermissionDialogProps = {
  visible: boolean;
  onClose: () => void;
};

export function StatementPhotoPermissionDialog({
  visible,
  onClose: handleClose,
}: StatementPhotoPermissionDialogProps) {
  function handleOpenSettings() {
    handleClose();
    void Linking.openSettings();
  }

  return (
    <ConfirmDialog
      visible={visible}
      title="사진 권한이 필요해요"
      description={
        '정산서 이미지를 앨범에 저장하려면\n설정에서 사진 접근을 허용해주세요.'
      }
      cancelLabel="닫기"
      confirmLabel="설정으로 이동"
      confirmVariant="primary"
      onCancel={handleClose}
      onConfirm={handleOpenSettings}
    />
  );
}

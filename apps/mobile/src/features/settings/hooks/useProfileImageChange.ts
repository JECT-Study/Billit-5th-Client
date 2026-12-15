import { useState } from 'react';

import { useChangeProfileImageMutation } from '@/features/settings/hooks/useChangeProfileImageMutation';
import { pickProfileImage } from '@/features/settings/profileImage';
import { parseApiError } from '@/lib/apiError';
import type { ImageSource } from '@/shared/ui/ImageSourceDialog';

const PICK_FAILURE_MESSAGE = '사진을 불러오지 못했어요. 다시 시도해주세요.';
const UPLOAD_FAILURE_MESSAGE =
  '프로필 사진을 바꾸지 못했어요. 다시 시도해주세요.';

export function useProfileImageChange(onError: (message: string) => void) {
  const mutation = useChangeProfileImageMutation();
  const [isSourceDialogOpen, setIsSourceDialogOpen] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false);
  const isBusy = isPicking || mutation.isPending;

  function handleOpen() {
    if (!isBusy) setIsSourceDialogOpen(true);
  }

  async function handleSelect(source: ImageSource) {
    if (isBusy) return;
    setIsPicking(true);
    const result = await pickProfileImage(source).catch(() => null);
    setIsPicking(false);
    if (!result) {
      onError(PICK_FAILURE_MESSAGE);
      return;
    }
    if (result.status === 'denied') {
      setIsPermissionDialogOpen(!result.canAskAgain);
      return;
    }
    if (result.status !== 'picked') return;
    mutation.mutate(result.image, {
      onError: (error) =>
        onError(parseApiError(error)?.message ?? UPLOAD_FAILURE_MESSAGE),
    });
  }

  return {
    isBusy,
    isUploading: mutation.isPending,
    handleOpen,
    sourceDialog: {
      visible: isSourceDialogOpen,
      title: '사진을 골라주세요',
      onClose: () => setIsSourceDialogOpen(false),
      onSelect: handleSelect,
    },
    permissionDialog: {
      visible: isPermissionDialogOpen,
      description:
        '프로필 사진을 촬영하려면\n설정에서 카메라 접근을 허용해주세요.',
      onClose: () => setIsPermissionDialogOpen(false),
    },
  };
}

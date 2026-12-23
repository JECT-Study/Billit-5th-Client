import { useState } from 'react';

import {
  pickReceiptImage,
  type ReceiptImageSource,
} from '@/features/expense/receipt/receiptImage';
import type { ReceiptImage } from '@/features/expense/receipt/services/receiptRecognitionApi';

export function useReceiptScan(
  onPicked: (image: ReceiptImage) => void,
  onError: (message: string) => void,
) {
  const [isOpen, setIsOpen] = useState(false);
  const [isPicking, setIsPicking] = useState(false);
  const [isPermissionDialogOpen, setIsPermissionDialogOpen] = useState(false);

  function handleOpen() {
    if (!isPicking) setIsOpen(true);
  }

  async function handleSelect(source: ReceiptImageSource) {
    if (isPicking) return;
    setIsPicking(true);
    try {
      const result = await pickReceiptImage(source);
      if (result.status === 'denied')
        setIsPermissionDialogOpen(result.canAskAgain === false);
      if (result.status === 'picked') onPicked(result.image);
    } catch {
      onError('사진을 불러오지 못했어요. 다시 시도해주세요.');
    } finally {
      setIsPicking(false);
    }
  }

  return {
    isPicking,
    handleOpen,
    scanDialog: {
      visible: isOpen,
      title: '스캔 방식을 골라주세요',
      description:
        '영수증 사진은 Google AI로 보내 인식해요.\n카드번호나 이름은 가리고 촬영해주세요.',
      onClose: () => setIsOpen(false),
      onSelect: handleSelect,
    },
    permissionDialog: {
      visible: isPermissionDialogOpen,
      description: '영수증을 촬영하려면\n설정에서 카메라 접근을 허용해주세요.',
      onClose: () => setIsPermissionDialogOpen(false),
    },
  };
}

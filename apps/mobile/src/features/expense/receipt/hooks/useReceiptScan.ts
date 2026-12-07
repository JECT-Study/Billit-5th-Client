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
      onClose: () => setIsOpen(false),
      onSelect: handleSelect,
    },
    permissionDialog: {
      visible: isPermissionDialogOpen,
      onClose: () => setIsPermissionDialogOpen(false),
    },
  };
}

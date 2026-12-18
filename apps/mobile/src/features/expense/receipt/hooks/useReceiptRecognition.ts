import { useEffect, useRef } from 'react';
import { InteractionManager } from 'react-native';
import { useMutation } from '@tanstack/react-query';

import { toDateString } from '@/shared/ui/DatePicker';
import {
  getReceiptSplitType,
  hasReceiptFormValues,
  toReceiptFormValues,
  type ReceiptFormValues,
  type ScanMode,
} from '@/features/expense/receipt/receiptFormValues';
import { isReceiptConsentRequiredError } from '@/features/expense/receipt/receiptConsent';
import type { ReceiptRecognition } from '@/features/expense/receipt/receiptRecognitionSchema';
import {
  recognizeReceipt,
  type ReceiptImage,
  type ReceiptSplitType,
} from '@/features/expense/receipt/services/receiptRecognitionApi';
import { toElapsedSec, trackEvent } from '@/lib/analytics';
import { parseApiError } from '@/lib/apiError';

export const RECEIPT_RECOGNITION_FAILURE_MESSAGE = '영수증 인식에 실패했어요';

function getReceiptRecognitionErrorMessage(error: unknown) {
  const apiError = parseApiError(error);
  if (
    apiError?.code === 'EXPENSE_NOT_RECEIPT' ||
    !apiError?.status ||
    apiError.status >= 500
  ) {
    return RECEIPT_RECOGNITION_FAILURE_MESSAGE;
  }
  // 용량·형식·권한 오류는 사용자가 조치할 수 있도록 서버 안내를 표시한다.
  return apiError.message ?? RECEIPT_RECOGNITION_FAILURE_MESSAGE;
}

export type RecognizedExpense = {
  values: ReceiptFormValues;
  splitType: ReceiptSplitType;
  items: ReceiptRecognition['items'];
};

export type ReceiptRecognitionRequest = {
  image: ReceiptImage;
  mode: ScanMode;
};

export function useReceiptRecognition(
  tripId: string | undefined,
  initialReceiptUri: string | undefined,
  onRecognized: (result: RecognizedExpense) => void,
  onError: (message: string) => void,
  onConsentRequired: (request: ReceiptRecognitionRequest) => void,
) {
  const initialAttempt = useRef(false);
  const { mutate, isPending } = useMutation({
    mutationFn: ({ image, mode }: ReceiptRecognitionRequest) => {
      if (!tripId) throw new Error('여행 정보가 없습니다.');
      return recognizeReceipt(
        tripId,
        image,
        mode === 'auto' ? 'BY_ITEM' : mode,
      );
    },
    onMutate: () => ({ startedAt: Date.now() }),
    onSuccess: (recognition, { mode }, { startedAt }) => {
      const splitType = getReceiptSplitType(recognition.items.length, mode);
      const values = toReceiptFormValues(
        recognition,
        toDateString(new Date()),
        splitType,
      );
      const items = splitType === 'BY_ITEM' ? recognition.items : [];
      if (!hasReceiptFormValues(values) && items.length === 0) {
        onError(RECEIPT_RECOGNITION_FAILURE_MESSAGE);
        return;
      }
      trackEvent('complete_ocr', { elapsed_sec: toElapsedSec(startedAt) });
      onRecognized({ values, splitType, items });
    },
    onError: (error, variables) => {
      if (isReceiptConsentRequiredError(error)) {
        onConsentRequired(variables);
        return;
      }
      onError(getReceiptRecognitionErrorMessage(error));
    },
  });

  useEffect(() => {
    if (!initialReceiptUri || initialAttempt.current) return;
    const task = InteractionManager.runAfterInteractions(() => {
      if (initialAttempt.current) return;
      initialAttempt.current = true;
      mutate({
        image: {
          uri: initialReceiptUri,
          mimeType: 'image/jpeg',
          fileName: 'receipt.jpg',
        },
        mode: 'auto',
      });
    });
    return () => task.cancel();
  }, [initialReceiptUri, mutate]);

  return { recognize: mutate, isPending };
}

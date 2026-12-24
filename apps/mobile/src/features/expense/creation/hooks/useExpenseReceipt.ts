import { randomUUID } from 'expo-crypto';
import { useEffect, useRef, useState } from 'react';
import { InteractionManager } from 'react-native';

import { markReceiptApplied } from '@/features/expense/creation/expenseTracking';
import { useReceiptConsentGate } from '@/features/expense/receipt/hooks/useReceiptConsentGate';
import {
  useReceiptRecognition,
  type ReceiptRecognitionRequest,
  type RecognizedExpense,
} from '@/features/expense/receipt/hooks/useReceiptRecognition';
import { useReceiptScan } from '@/features/expense/receipt/hooks/useReceiptScan';
import { toReceiptItems } from '@/features/expense/receipt/receiptFormValues';
import type { ExpenseFormFields } from '@/features/expense/shared/hooks/useExpenseFormFields';
import type { ExpenseFormToast } from '@/features/expense/shared/hooks/useExpenseFormToast';
import { toDateString } from '@/shared/ui/DatePicker';

type ExpenseReceiptParams = {
  tripId: string | undefined;
  initialReceiptUri?: string;
  initialReceiptResult?: string;
  fields: ExpenseFormFields;
  toast: ExpenseFormToast;
};

/** 영수증을 찍거나 골라 인식한 결과를 지출 입력값에 채운다. */
export function useExpenseReceipt({
  tripId,
  initialReceiptUri,
  initialReceiptResult,
  fields,
  toast,
}: ExpenseReceiptParams) {
  // 인식 결과를 채운 횟수. 바뀔 때마다 폼이 빈 필수 항목을 강조한다.
  const [appliedCount, setAppliedCount] = useState(0);

  function applyReceipt({ values, splitType, items }: RecognizedExpense) {
    markReceiptApplied();
    fields.setSplitType(splitType);
    fields.setName(values.name ?? '');
    fields.setPaidDate(values.paidDate ?? toDateString(new Date()));
    fields.setCurrency(values.currency ?? null);
    fields.setAmount(values.amount ?? '');
    fields.setDiscount(values.discount ?? '');
    fields.itemForm.handleReplaceItems(toReceiptItems(items, randomUUID));
    toast.show('영수증 내용을 불러왔어요. 확인 후 수정해주세요.', 'compact');
    setAppliedCount((count) => count + 1);
  }

  const isInitialResultApplied = useRef(false);
  useEffect(() => {
    if (!initialReceiptResult || isInitialResultApplied.current) return;
    const task = InteractionManager.runAfterInteractions(() => {
      if (isInitialResultApplied.current) return;
      isInitialResultApplied.current = true;
      try {
        applyReceipt(JSON.parse(initialReceiptResult) as RecognizedExpense);
      } catch {
        toast.show('영수증 인식 결과를 불러오지 못했어요.');
      }
    });
    return () => task.cancel();
    // 최초 진입 시 한 번만 적용한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialReceiptResult]);

  const consent = useReceiptConsentGate(toast.show);
  const { recognize, isPending: isRecognizing } = useReceiptRecognition(
    tripId,
    initialReceiptUri,
    applyReceipt,
    toast.show,
    handleConsentRequired,
  );
  const scan = useReceiptScan(
    (image) => recognize({ image, mode: fields.splitType }),
    toast.show,
  );

  function handleConsentRequired(request: ReceiptRecognitionRequest) {
    consent.handleConsentRequired(() => {
      recognize(request);
    });
  }

  function openScan() {
    void consent.requestScan(scan.handleOpen);
  }

  return {
    scan,
    openScan,
    consentDialog: consent.consentDialog,
    isRecognizing,
    appliedCount,
    isReading: scan.isPicking || isRecognizing,
  };
}

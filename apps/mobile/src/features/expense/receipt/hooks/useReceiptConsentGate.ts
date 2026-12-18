import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';

import { RECEIPT_CONSENT_SAVE_FAILURE_MESSAGE } from '@/features/expense/receipt/receiptConsent';
import { useUpdateOptionalConsentsMutation } from '@/features/settings/hooks/useUpdateOptionalConsentsMutation';
import { meKeys } from '@/features/settings/meKeys';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';
import { getOptionalConsents } from '@/features/settings/services/optionalConsentsApi';

export function useReceiptConsentGate(onError: (message: string) => void) {
  const queryClient = useQueryClient();
  const updateConsents = useUpdateOptionalConsentsMutation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const pendingRef = useRef<(() => void) | null>(null);
  const isCheckingRef = useRef(false);

  async function readIsAgreed() {
    const cached = queryClient.getQueryData<OptionalConsents>(
      meKeys.optionalConsents(),
    );
    if (cached) return cached.isOverseasTransferAgreed;
    try {
      const consents = await queryClient.fetchQuery({
        queryKey: meKeys.optionalConsents(),
        queryFn: getOptionalConsents,
      });
      return consents.isOverseasTransferAgreed;
    } catch {
      // 조회에 실패해도 스캔은 막지 않는다. 동의가 없으면 인식 요청이 403으로 알려 준다.
      return null;
    }
  }

  function openDialog(onAllowed: () => void) {
    pendingRef.current = onAllowed;
    setIsDialogOpen(true);
  }

  async function requestScan(onAllowed: () => void) {
    if (isCheckingRef.current || isDialogOpen) return;
    isCheckingRef.current = true;
    try {
      const isAgreed = await readIsAgreed();
      if (isAgreed === false) {
        openDialog(onAllowed);
        return;
      }
      onAllowed();
    } finally {
      isCheckingRef.current = false;
    }
  }

  // 다른 기기에서 철회해 캐시가 낡은 경우다. 다음 스캔부터는 요청 전에 팝업을 띄운다.
  function handleConsentRequired(onAllowed: () => void) {
    queryClient.setQueryData<OptionalConsents>(
      meKeys.optionalConsents(),
      (consents) =>
        consents && { ...consents, isOverseasTransferAgreed: false },
    );
    openDialog(onAllowed);
  }

  function closeDialog() {
    pendingRef.current = null;
    setIsDialogOpen(false);
  }

  function handleCancel() {
    if (updateConsents.isPending) return;
    closeDialog();
  }

  async function handleAgree() {
    if (updateConsents.isPending) return;
    const onAllowed = pendingRef.current;
    try {
      await updateConsents.mutateAsync({ isOverseasTransferAgreed: true });
    } catch {
      closeDialog();
      onError(RECEIPT_CONSENT_SAVE_FAILURE_MESSAGE);
      return;
    }
    closeDialog();
    onAllowed?.();
  }

  return {
    requestScan,
    handleConsentRequired,
    consentDialog: {
      visible: isDialogOpen,
      isSaving: updateConsents.isPending,
      onCancel: handleCancel,
      onAgree: handleAgree,
    },
  };
}

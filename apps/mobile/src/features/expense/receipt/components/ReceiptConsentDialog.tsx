import { Pressable } from 'react-native';

import { openTermsContent } from '@/features/auth/services/openTermsContent';
import { RECEIPT_CONSENT_DIALOG_CONTENT } from '@/features/expense/receipt/receiptConsent';
import { getTermsUrl } from '@/lib/webUrl';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Text } from '@/shared/ui/Text';

type ReceiptConsentDialogProps = {
  visible: boolean;
  isSaving: boolean;
  onCancel: () => void;
  onAgree: () => void;
  onError: (message: string) => void;
};

export function ReceiptConsentDialog({
  visible,
  isSaving,
  onCancel,
  onAgree,
  onError,
}: ReceiptConsentDialogProps) {
  function handleCancel() {
    onCancel();
  }

  function handleAgree() {
    onAgree();
  }

  async function handlePressTerms() {
    const url = getTermsUrl('ocr');
    if (!url) {
      onError('안내 내용을 준비하고 있어요.');
      return;
    }
    try {
      await openTermsContent(url);
    } catch {
      onError('안내를 열지 못했어요. 잠시 후 다시 시도해주세요.');
    }
  }

  return (
    <ConfirmDialog
      visible={visible}
      title={RECEIPT_CONSENT_DIALOG_CONTENT.title}
      description={RECEIPT_CONSENT_DIALOG_CONTENT.description}
      cancelLabel={RECEIPT_CONSENT_DIALOG_CONTENT.cancelLabel}
      confirmLabel={RECEIPT_CONSENT_DIALOG_CONTENT.agreeLabel}
      confirmVariant="primary"
      onCancel={handleCancel}
      onConfirm={handleAgree}
      isConfirming={isSaving}
      compactActions
    >
      <Pressable
        accessibilityRole="link"
        onPress={handlePressTerms}
        hitSlop={8}
        className="mt-[22px] self-center"
      >
        <Text className="text-body-2 text-sky-60 font-semibold underline">
          {RECEIPT_CONSENT_DIALOG_CONTENT.termsLabel}
        </Text>
      </Pressable>
    </ConfirmDialog>
  );
}

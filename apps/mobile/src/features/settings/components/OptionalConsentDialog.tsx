import { useState, type ReactNode } from 'react';
import { Pressable } from 'react-native';

import {
  isTermsContentUrl,
  openTermsContent,
} from '@/features/auth/services/openTermsContent';
import type { OptionalConsentItem } from '@/features/settings/optionalConsentItems';
import { getTermsUrl } from '@/lib/webUrl';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Text } from '@/shared/ui/Text';

type OptionalConsentDialogProps = {
  item: OptionalConsentItem | null;
  toast?: ReactNode;
  onCancel: () => void;
  onAgree: () => void;
  onError: (message: string) => void;
};

export function OptionalConsentDialog({
  item,
  toast,
  onCancel,
  onAgree,
  onError,
}: OptionalConsentDialogProps) {
  // 닫히는 동안에도 내용이 비지 않게 마지막 항목을 남겨 둔다.
  const [shownItem, setShownItem] = useState(item);
  if (item && item !== shownItem) setShownItem(item);

  function handleCancel() {
    onCancel();
  }

  function handleAgree() {
    onAgree();
  }

  async function handlePressTerms() {
    const url = shownItem && getTermsUrl(shownItem.termsPath);
    if (!url || !isTermsContentUrl(url)) {
      onError('동의서를 준비하고 있어요.');
      return;
    }
    try {
      await openTermsContent(url);
    } catch {
      onError('동의서를 열지 못했어요. 잠시 후 다시 시도해주세요.');
    }
  }

  return (
    <ConfirmDialog
      visible={item !== null}
      title={shownItem?.dialogTitle ?? ''}
      description={shownItem?.description ?? ''}
      cancelLabel="취소"
      confirmLabel="동의하기"
      confirmVariant="primary"
      onCancel={handleCancel}
      onConfirm={handleAgree}
      overlay={toast}
      narrowPadding
    >
      <Pressable
        accessibilityRole="link"
        onPress={handlePressTerms}
        hitSlop={8}
        className="mt-12 self-center"
      >
        <Text className="text-body-2 text-sky-60 font-semibold underline">
          동의서 보기
        </Text>
      </Pressable>
    </ConfirmDialog>
  );
}

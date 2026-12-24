import { useState } from 'react';
import { Modal } from 'react-native';

import {
  isTermsContentUrl,
  openTermsContent,
} from '@/features/auth/services/openTermsContent';
import { SettingsMenuRow } from '@/features/settings/components/SettingsMenuRow';
import { SettingsMenuSection } from '@/features/settings/components/SettingsMenuSection';
import {
  copySupportEmail,
  openSupportMail,
  SUPPORT_EMAIL,
  type SupportMailType,
} from '@/features/settings/supportMail';
import { getPrivacyPolicyUrl } from '@/lib/webUrl';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import {
  Bug24RegularIcon,
  ChatConversationIcon,
  InfoIcon,
} from '@/shared/ui/icons';
import { Toast } from '@/shared/ui/Toast';

const COPY_SUCCEEDED_MESSAGE = '메일 주소를 복사했어요';
const COPY_FAILED_MESSAGE = '복사하지 못했어요';
const PRIVACY_POLICY_NOT_READY_MESSAGE = '안내 내용을 준비하고 있어요.';
const PRIVACY_POLICY_OPEN_FAILED_MESSAGE =
  '개인정보 처리방침을 열지 못했어요. 잠시 후 다시 시도해주세요.';

type SupportMailSectionProps = {
  onShowToast: (message: string) => void;
};

export function SupportMailSection({ onShowToast }: SupportMailSectionProps) {
  const [isDialogVisible, setIsDialogVisible] = useState(false);
  const [isCopying, setIsCopying] = useState(false);
  const [dialogToastMessage, setDialogToastMessage] = useState<string | null>(
    null,
  );

  async function handleOpenMail(type: SupportMailType) {
    const isOpened = await openSupportMail(type);
    if (!isOpened) setIsDialogVisible(true);
  }

  function handlePressBugReport() {
    void handleOpenMail('bugReport');
  }

  function handlePressInquiry() {
    void handleOpenMail('inquiry');
  }

  async function handleOpenPrivacyPolicy() {
    const url = getPrivacyPolicyUrl();
    if (!url || !isTermsContentUrl(url)) {
      onShowToast(PRIVACY_POLICY_NOT_READY_MESSAGE);
      return;
    }
    try {
      await openTermsContent(url);
    } catch {
      onShowToast(PRIVACY_POLICY_OPEN_FAILED_MESSAGE);
    }
  }

  function handlePressPrivacyPolicy() {
    void handleOpenPrivacyPolicy();
  }

  function handleCloseDialog() {
    if (isCopying) return;
    setIsDialogVisible(false);
    setDialogToastMessage(null);
  }

  async function handleCopyEmail() {
    if (isCopying) return;
    setIsCopying(true);
    const isCopied = await copySupportEmail();
    setIsCopying(false);
    if (!isCopied) {
      setDialogToastMessage(COPY_FAILED_MESSAGE);
      return;
    }
    setIsDialogVisible(false);
    setDialogToastMessage(null);
    onShowToast(COPY_SUCCEEDED_MESSAGE);
  }

  function handleDismissDialogToast() {
    setDialogToastMessage(null);
  }

  return (
    <>
      <SettingsMenuSection title="문의 및 공지">
        <SettingsMenuRow
          label="버그 제보"
          icon={Bug24RegularIcon}
          onPress={handlePressBugReport}
        />
        <SettingsMenuRow
          label="문의 및 신고"
          icon={ChatConversationIcon}
          onPress={handlePressInquiry}
        />
        <SettingsMenuRow
          label="개인정보 처리방침"
          icon={InfoIcon}
          onPress={handlePressPrivacyPolicy}
        />
      </SettingsMenuSection>

      {/* 화면의 Toast는 Modal 아래에 깔리므로, 팝업을 띄운 채 보여 줄 토스트는 같은 Modal 안에 둔다. */}
      <Modal
        visible={isDialogVisible}
        transparent
        animationType="fade"
        onRequestClose={handleCloseDialog}
      >
        <ConfirmDialog
          inline
          visible
          title="메일 앱을 열 수 없어요"
          description={`${SUPPORT_EMAIL}으로 문의해 주세요.`}
          cancelLabel="닫기"
          confirmLabel="주소 복사"
          confirmVariant="primary"
          onCancel={handleCloseDialog}
          onConfirm={handleCopyEmail}
          isConfirming={isCopying}
        />
        {dialogToastMessage ? (
          <Toast
            message={dialogToastMessage}
            onDismiss={handleDismissDialogToast}
          />
        ) : null}
      </Modal>
    </>
  );
}

import { parseApiError } from '@/lib/apiError';

const RECEIPT_CONSENT_REQUIRED_CODE = 'EXPENSE_RECEIPT_CONSENT_REQUIRED';

export const RECEIPT_CONSENT_SAVE_FAILURE_MESSAGE =
  '동의를 저장하지 못했어요. 잠시 후 다시 시도해주세요.';

export const RECEIPT_CONSENT_DIALOG_CONTENT = {
  title: '영수증을 자동으로 입력할까요?',
  description:
    '영수증 사진을 해외에 있는 Google AI로\n보내 인식해요. 이용하려면 개인정보 국외 이전\n동의가 필요해요.',
  termsLabel: '국외 이전 내용 보기',
  cancelLabel: '취소',
  agreeLabel: '동의하기',
} as const;

// 403에는 여행 참여 권한 없음(COMMON_FORBIDDEN)도 있어 오류 코드로 구분한다.
export function isReceiptConsentRequiredError(error: unknown) {
  const apiError = parseApiError(error);
  return (
    apiError?.status === 403 && apiError.code === RECEIPT_CONSENT_REQUIRED_CODE
  );
}

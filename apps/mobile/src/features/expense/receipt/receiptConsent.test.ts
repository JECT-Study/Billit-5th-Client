import { AxiosError } from 'axios';

import { isReceiptConsentRequiredError } from '@/features/expense/receipt/receiptConsent';

function toApiError(status: number, code: string) {
  return new AxiosError('error', undefined, undefined, undefined, {
    status,
    data: { code, message: '서버 메시지' },
  } as never);
}

describe('isReceiptConsentRequiredError', () => {
  it('국외 이전 동의가 없어 거절된 403이면 true', () => {
    expect(
      isReceiptConsentRequiredError(
        toApiError(403, 'EXPENSE_RECEIPT_CONSENT_REQUIRED'),
      ),
    ).toBe(true);
  });

  it('여행 참여 권한이 없는 403이면 false', () => {
    expect(
      isReceiptConsentRequiredError(toApiError(403, 'COMMON_FORBIDDEN')),
    ).toBe(false);
  });

  it('API 오류가 아니면 false', () => {
    expect(isReceiptConsentRequiredError(new Error('네트워크'))).toBe(false);
  });
});

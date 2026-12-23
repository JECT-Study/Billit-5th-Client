import { ANALYTICS_SERVICES } from '@/features/auth/analyticsServices';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';
import type { TermsPath } from '@/lib/webUrl';

export type OptionalConsentField = keyof OptionalConsents;

export type OptionalConsentItem = {
  field: OptionalConsentField;
  title: string;
  dialogTitle: string;
  description: string;
  termsPath: TermsPath;
};

export const OPTIONAL_CONSENT_ITEMS: readonly OptionalConsentItem[] = [
  {
    field: 'isUsageAnalyticsAgreed',
    title: ANALYTICS_SERVICES.usage_analytics.title,
    dialogTitle: `${ANALYTICS_SERVICES.usage_analytics.title} 동의 (선택)`,
    description: ANALYTICS_SERVICES.usage_analytics.description,
    termsPath: 'usage_analytics',
  },
  {
    field: 'isErrorAnalyticsAgreed',
    title: ANALYTICS_SERVICES.error_analytics.title,
    dialogTitle: `${ANALYTICS_SERVICES.error_analytics.title} 동의 (선택)`,
    description: ANALYTICS_SERVICES.error_analytics.description,
    termsPath: 'error_analytics',
  },
  {
    field: 'isOverseasTransferAgreed',
    title: '영수증 자동 입력',
    dialogTitle: '영수증 자동 입력\n국외 이전 동의 (선택)',
    // TODO: 확정 문구가 나오면 교체한다.
    description: '영수증 사진을 인식해 지출 정보를\n자동으로 입력해요.',
    termsPath: 'ocr',
  },
];

export function findOptionalConsentItem(field: OptionalConsentField) {
  return OPTIONAL_CONSENT_ITEMS.find((item) => item.field === field);
}

export const OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE =
  '동의 설정을 저장하지 못했어요. 잠시 후 다시 시도해주세요.';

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
    description:
      '기능별 이용 기록을 분석해 서비스를\n개선해요. 동의하면 이용 기록을 미국\nGoogle로 보내요.',
    termsPath: 'usage_analytics',
  },
  {
    field: 'isErrorAnalyticsAgreed',
    title: ANALYTICS_SERVICES.error_analytics.title,
    dialogTitle: `${ANALYTICS_SERVICES.error_analytics.title} 동의 (선택)`,
    description:
      '앱 오류의 원인을 파악하고\n안정성을 개선해요. 동의하면 오류 기록을\n미국 Sentry로 보내요.',
    termsPath: 'error_analytics',
  },
  {
    field: 'isOverseasTransferAgreed',
    title: '영수증 자동 입력',
    dialogTitle: '영수증 자동 입력 국외 이전 동의\n(선택)',
    description:
      '영수증 사진 전체를 해외에 있는 Google\nAI로 보내 지출 정보를 자동으로 입력해요.\n동의하지 않아도 직접 입력할 수 있어요.',
    termsPath: 'ocr',
  },
];

export function findOptionalConsentItem(field: OptionalConsentField) {
  return OPTIONAL_CONSENT_ITEMS.find((item) => item.field === field);
}

export const OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE =
  '동의 설정을 저장하지 못했어요. 잠시 후 다시 시도해주세요.';

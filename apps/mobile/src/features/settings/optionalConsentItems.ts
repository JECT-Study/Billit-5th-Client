import { ANALYTICS_SERVICES } from '@/features/auth/analyticsServices';
import type { OptionalConsents } from '@/features/settings/optionalConsentsSchema';

export type OptionalConsentField = keyof OptionalConsents;

export type OptionalConsentItem = {
  field: OptionalConsentField;
  title: string;
};

export const OPTIONAL_CONSENT_ITEMS: readonly OptionalConsentItem[] = [
  {
    field: 'isUsageAnalyticsAgreed',
    title: ANALYTICS_SERVICES.usage_analytics.title,
  },
  {
    field: 'isErrorAnalyticsAgreed',
    title: ANALYTICS_SERVICES.error_analytics.title,
  },
  { field: 'isOverseasTransferAgreed', title: '영수증 자동 입력' },
];

export const OPTIONAL_CONSENT_SAVE_FAILURE_MESSAGE =
  '동의 설정을 저장하지 못했어요. 잠시 후 다시 시도해주세요.';

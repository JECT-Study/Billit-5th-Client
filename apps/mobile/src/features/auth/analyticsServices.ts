import type { AnalyticsKind } from '@/features/auth/signupTerms';

export const ANALYTICS_SERVICES: Record<
  AnalyticsKind,
  { title: string; provider: string; description: string }
> = {
  usage_analytics: {
    title: '앱 이용 통계 분석',
    provider: 'Google Analytics',
    description: '기능별 이용 기록을 분석해 서비스를 개선해요.',
  },
  error_analytics: {
    title: '앱 오류 분석',
    provider: 'Sentry',
    description: '앱 오류의 원인을 파악하고 안정성을 개선해요.',
  },
};

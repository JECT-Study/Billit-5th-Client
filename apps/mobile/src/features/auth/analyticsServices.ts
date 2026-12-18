import type {
  AnalyticsKind,
  AnalyticsTerms,
} from '@/features/auth/signupTerms';

export const ANALYTICS_SERVICES: Record<
  AnalyticsKind,
  { title: string; provider: string; description: string }
> = {
  usage_analytics: {
    title: '앱 이용 통계 분석',
    provider: 'Google 미국',
    description: '기능별 이용 기록을 분석해 서비스를 개선해요.',
  },
  error_analytics: {
    title: '앱 오류 분석',
    provider: 'Sentry 미국',
    description: '앱 오류의 원인을 파악하고 안정성을 개선해요.',
  },
};

export function getAnalyticsTitle(terms: readonly AnalyticsTerms[]) {
  const [first] = terms;
  return terms.length === 1 && first
    ? ANALYTICS_SERVICES[first.kind].title
    : '앱 이용 통계 및 오류 분석';
}

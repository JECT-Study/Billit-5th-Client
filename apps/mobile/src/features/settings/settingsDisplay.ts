import type { SocialProvider } from '@/features/settings/meSchema';

export const SOCIAL_PROVIDER_LABELS: Record<SocialProvider, string> = {
  KAKAO: '카카오 로그인',
  GOOGLE: '구글 로그인',
  APPLE: '애플 로그인',
};

export function formatAppVersion(version: string | undefined) {
  return version ? `앱 버전 ${version}` : null;
}
